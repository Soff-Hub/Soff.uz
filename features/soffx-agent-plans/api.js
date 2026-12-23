import Axios from 'axios';
import { api, baseURL } from '~/repositories/api';
import { safeLocalStorage } from '~/shared/utilities/safe-local-storage';

const BASE = 'customer/platform-sub/agents/';

// Public: only the tariffs on sale, already in display order. Sent without a token on purpose.
export const fetchAgentPlans = async (agent) => {
    const { data } = await Axios.get(`${baseURL}${BASE}plans/`, { params: { agent } });
    return Array.isArray(data) ? data : [];
};

// {plan, period: 'month' | 'year', provider: 'card' | 'click' | 'payme', card?, return_url?}
// → 201 purchase; with Click and Payme it also has `url` to open.
export const buyAgentPlan = (body) => api.post(`${BASE}buy/`, body).then((res) => res.data);

// Every Soffx agent the user has bought, expired ones too, newest first: {count, next, previous, results}.
// Only paid purchases come; a refunded one stays, with nothing marking the refund.
export const fetchAgentPurchases = async ({ limit = 10, offset = 0 } = {}) => {
    const { data } = await api.get(`${BASE}purchases/`, { params: { limit, offset } });
    if (Array.isArray(data)) return { count: data.length, results: data };
    return { count: data?.count ?? 0, results: data?.results || [] };
};

// The user's agent purchases. Read defensively: a plain list or a paginated one.
export const fetchMyAgents = async () => {
    const { data } = await api.get(`${BASE}my/`);
    if (Array.isArray(data)) return data;
    return data?.results || data?.items || data?.purchases || [];
};

// Public: every agent's one price, the old way of selling ("price", not a tariff):
// [{agent, title, price, duration_days}]. The Support agent is sold this way: a tariff needs credits,
// and its auto-replies spend none.
export const fetchAgentPrices = async () => {
    const { data } = await Axios.get(`${baseURL}${BASE}`);
    return Array.isArray(data) ? data : data?.results || [];
};

// Soffx learns of a purchase from the user's next request to it, and only then resumes what the term
// had stopped (Instagram auto-replies). So right after a payment it is asked once. A failure changes
// nothing for the user: the agent's own page asks again when it opens.
// Plain fetch on purpose: Soffx answers 403 to a user with no business there yet, and the axios
// instances here sign the user out of Soff.uz on any 401/403.
export const notifySoffxOfPurchase = async () => {
    try {
        const access = JSON.parse(safeLocalStorage.getItem('user') || 'null')?.access;
        if (!access) return;
        await fetch(`${baseURL}soffx-agent/api/me`, { headers: { Authorization: `Bearer ${access}` } });
    } catch {
        // Offline or blocked: the agent's page asks when it opens
    }
};
