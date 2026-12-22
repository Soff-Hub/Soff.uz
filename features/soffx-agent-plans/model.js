import { useQuery } from '@tanstack/react-query';
import { fetchAgentPlans } from './api';

// Soff.uz agent page id → the backend agent key. Marketolog sells the whole team (`all`).
export const SOFFX_AGENT_KEYS = {
    editor: 'montage',
    designer: 'design',
    copywriter: 'copy',
    smm: 'smm',
    targetolog: 'ads',
    marketolog: 'all',
};

// The backend agent key → the Soff.uz agent page id (`all` is the whole team, sold by Marketolog)
export const AGENT_PAGE_BY_KEY = Object.fromEntries(Object.entries(SOFFX_AGENT_KEYS).map(([page, key]) => [key, page]));

// The purchase history (`agents/purchases/`), refreshed once a Click or Payme payment is confirmed
export const AGENT_PURCHASES_QUERY_KEY = ['soffx-agent-purchases'];

export const AGENT_PURCHASES_URL = '/account/agents';

export const agentPlansQueryKey = (agentKey) => ['soffx-agent-plans', agentKey];

export const useAgentPlans = (agentKey) =>
    useQuery({
        queryKey: agentPlansQueryKey(agentKey),
        queryFn: () => fetchAgentPlans(agentKey),
        enabled: Boolean(agentKey),
        staleTime: 60 * 1000,
    });

export const PERIOD_MONTH = 'month';
export const PERIOD_YEAR = 'year';

// What the user pays now and what the big "/ oy" price shows.
export const planAmount = (plan, period) => (period === PERIOD_YEAR ? plan.yearly_price : plan.price);
export const planMonthlyPrice = (plan, period) =>
    period === PERIOD_YEAR ? plan.yearly_price_per_month : plan.price;

// Where Click and Payme send the user back; the id lets the page find the purchase.
export const PAYMENT_QUERY_PARAM = 'agent_payment';
