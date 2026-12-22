import Axios from 'axios';
import { api, baseURL } from '~/repositories/api';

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
