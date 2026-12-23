import { AGENT_CHAT_URL } from '~/entities/ai-agent/model';
import { useQuery } from '@tanstack/react-query';
import { fetchAgentPlans, fetchAgentPrices } from './api';

// Soff.uz agent page id → the backend agent key. Marketolog sells the whole team (`all`).
export const SOFFX_AGENT_KEYS = {
    editor: 'montage',
    designer: 'design',
    copywriter: 'copy',
    smm: 'smm',
    targetolog: 'ads',
    marketolog: 'all',
    // Instagram auto-replies by rules, no AI and no credits; sold by its one price, not by tariffs
    support: 'support',
};

// The Support agent (docs/soffx_agent_support_frontend_guide.md). Its page, /agents/support, is not in
// the catalogue until Meta approves the app: only accounts added as testers can connect Instagram.
export const SUPPORT_AGENT_KEY = 'support';
export const SUPPORT_APP_URL = '/agent/support';

// Agents with no portrait under /static/img/agents/ (rows show a mark instead)
export const AGENTS_WITHOUT_IMAGE = new Set(['support']);

// Where a bought agent opens: Support is a settings page, every other agent its chat
export const agentAppUrl = (agentKey) =>
    agentKey === SUPPORT_AGENT_KEY ? SUPPORT_APP_URL : `${AGENT_CHAT_URL}?agent=${AGENT_PAGE_BY_KEY[agentKey] || agentKey}`;

// The backend agent key → the Soff.uz agent page id (`all` is the whole team, sold by Marketolog)
export const AGENT_PAGE_BY_KEY = Object.fromEntries(Object.entries(SOFFX_AGENT_KEYS).map(([page, key]) => [key, page]));

// The purchase history (`agents/purchases/`), refreshed once a Click or Payme payment is confirmed
export const AGENT_PURCHASES_QUERY_KEY = ['soffx-agent-purchases'];

export const AGENT_PURCHASES_URL = '/account/agents';

export const agentPlansQueryKey = (agentKey) => ['soffx-agent-plans', agentKey];

// Every agent's one price (`agents/`); Support is sold by it
export const AGENT_PRICES_QUERY_KEY = ['soffx-agent-prices'];

export const useAgentPrice = (agentKey) =>
    useQuery({
        queryKey: AGENT_PRICES_QUERY_KEY,
        queryFn: fetchAgentPrices,
        staleTime: 60 * 1000,
        select: (items) => items.find((item) => item.agent === agentKey) || null,
    });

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
