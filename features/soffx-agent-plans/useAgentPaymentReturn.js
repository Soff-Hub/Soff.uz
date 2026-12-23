import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { useQueryClient } from '@tanstack/react-query';
import { fetchMyAgents, notifySoffxOfPurchase } from './api';
import { AGENT_PURCHASES_QUERY_KEY, PAYMENT_QUERY_PARAM } from './model';

const POLL_INTERVAL = 3000;
const POLL_ATTEMPTS = 20; // about a minute

const readPending = () => {
    try {
        return JSON.parse(sessionStorage.getItem(PAYMENT_QUERY_PARAM) || 'null');
    } catch {
        return null;
    }
};

// The purchase this return is about: by id when this tab started the payment, otherwise the
// newest paid purchase of this agent made after the payment started (or the newest one at all).
const findPurchase = (items, pending, agentKey) => {
    if (pending?.id != null) return items.find((item) => String(item.id) === String(pending.id)) || null;
    const ofAgent = items
        .filter((item) => item.agent === agentKey)
        .sort((a, b) => (b.id || 0) - (a.id || 0));
    return ofAgent[0] || null;
};

// After Click or Payme the user lands back on the agent page with ?agent_payment=1.
// Poll agents/my/ until the purchase is paid or failed. status: idle | checking | paid | failed | timeout.
export const useAgentPaymentReturn = ({ agentKey, enabled }) => {
    const router = useRouter();
    const marked = router.isReady && router.query[PAYMENT_QUERY_PARAM] != null;
    const [state, setState] = useState({ status: 'idle', purchase: null });
    const queryClient = useQueryClient();

    useEffect(() => {
        if (!marked || !enabled || !agentKey) return undefined;
        const pending = readPending();
        let cancelled = false;
        let timerId;
        let attempt = 0;

        const clearMark = () => {
            sessionStorage.removeItem(PAYMENT_QUERY_PARAM);
            const query = { ...router.query };
            delete query[PAYMENT_QUERY_PARAM];
            router.replace({ pathname: router.pathname, query }, undefined, { shallow: true, scroll: false });
        };

        const finish = (status, purchase) => {
            if (cancelled) return;
            setState({ status, purchase });
            // The purchase history shows the new one now that the payment has come
            if (status === 'paid') {
                queryClient.invalidateQueries({ queryKey: AGENT_PURCHASES_QUERY_KEY });
                // Soffx resumes what the term had stopped on the user's next request to it
                notifySoffxOfPurchase();
            }
            clearMark();
        };

        const poll = async () => {
            attempt += 1;
            try {
                const purchase = findPurchase(await fetchMyAgents(), pending, agentKey);
                if (cancelled) return;
                if (purchase?.status === 'paid') return finish('paid', purchase);
                if (purchase?.status === 'failed') return finish('failed', purchase);
            } catch {
                // A network hiccup: keep polling until the attempts run out.
            }
            if (cancelled) return;
            if (attempt >= POLL_ATTEMPTS) return finish('timeout', null);
            timerId = setTimeout(poll, POLL_INTERVAL);
        };

        setState({ status: 'checking', purchase: null });
        poll();
        return () => {
            cancelled = true;
            clearTimeout(timerId);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [marked, enabled, agentKey]);

    return { ...state, reset: () => setState({ status: 'idle', purchase: null }) };
};
