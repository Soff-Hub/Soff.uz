import { baseURL } from '~/repositories/api';
import { safeLocalStorage } from '~/shared/utilities/safe-local-storage';

// The student agent (docs: student_agent_frontend.md, part 1). Plain fetch, not the `api` axios instance:
// that one signs the user out of Soff.uz on any 401/403, and this API answers 403 `not_allowed` to a
// user who is simply not in the test list.
const BASE = `${baseURL}student-agent/`;
const CARDS_BASE = `${baseURL}customer/platform-sub/`;

export const accessToken = () => {
    try {
        return JSON.parse(safeLocalStorage.getItem('user') || 'null')?.access || null;
    } catch {
        return null;
    }
};

/** The signed-in user's id, from the JWT: keys the last chat per user */
export const currentUserId = () => {
    const token = accessToken();
    if (!token) return null;
    try {
        const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        return payload.user_id ?? payload.id ?? payload.sub ?? null;
    } catch {
        return null;
    }
};

/**
 * A failed request. `code` is the agent's `error` (`not_enough_tokens`, `busy`…), `auth` marks a 401/403
 * with only `detail`: a missing or stale token, or an account that is not verified.
 */
export class StudentApiError extends Error {
    constructor(status, data) {
        const text = typeof data?.text === 'string' ? data.text : typeof data?.detail === 'string' ? data.detail : '';
        super(text || `HTTP ${status}`);
        this.status = status;
        this.data = data || {};
        this.code = data?.error || null;
        this.text = text;
        this.auth = (status === 401 || status === 403) && !data?.error;
    }
}

const headers = (json = true) => {
    const h = {};
    const token = accessToken();
    if (token) h.Authorization = `Bearer ${token}`;
    if (json) h['Content-Type'] = 'application/json';
    return h;
};

const readJson = async (res) => {
    try {
        return await res.json();
    } catch {
        return null;
    }
};

const request = async (path, { method = 'GET', body, base = BASE } = {}) => {
    let res;
    try {
        res = await fetch(`${base}${path}`, {
            method,
            headers: headers(body !== undefined),
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
    } catch {
        throw new StudentApiError(0, { error: 'network' });
    }
    const data = res.status === 204 ? null : await readJson(res);
    if (!res.ok) throw new StudentApiError(res.status, data);
    return data;
};

// ---------- access and tokens ----------
/** `{balance}`; 404 `disabled`, 403 `not_allowed` or 403 with `detail` say the section is not for this user */
export const fetchTokens = () => request('tokens/');
export const fetchOperations = () => request('tokens/operations/').then((d) => d?.operations || []);
export const fetchPlans = () => request('tokens/plans/').then((d) => d?.plans || []);
/** {plan, provider, card?, return_url?} → 201 {id, status, tokens, amount, url, balance} */
export const checkout = (body) => request('tokens/checkout/', { method: 'POST', body });

// ---------- chats ----------
export const createChat = () => request('chats/', { method: 'POST', body: {} });
export const fetchChat = (id) => request(`chats/${id}/`);
export const fetchGenerations = () => request('generations/').then((d) => d?.generations || []);
/** The price the student saw on the card, as a number */
export const confirmGeneration = (id, tokenCost) =>
    request(`generations/${id}/confirm/`, { method: 'POST', body: { token_cost: Number(tokenCost) } });

/**
 * Sends a message and reads the SSE answer (`start`, `text`, `tool`, `card`, `error`, `done`). Rejects with
 * StudentApiError when the message is not taken (400, 404, 409 `busy`, 429). Resolves `true` when `done`
 * came, `false` when the stream broke off: then reload the chat, never resend on your own.
 */
export const sendMessage = async (chatId, text, onEvent, signal) => {
    let res;
    try {
        res = await fetch(`${BASE}chats/${chatId}/messages/`, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify({ text }),
            signal,
        });
    } catch (err) {
        if (err?.name === 'AbortError') return false;
        throw new StudentApiError(0, { error: 'network' });
    }
    if (!res.ok) throw new StudentApiError(res.status, await readJson(res));
    if (!res.body) return false;

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let done = false;
    try {
        for (;;) {
            const chunk = await reader.read();
            if (chunk.done) break;
            buffer += decoder.decode(chunk.value, { stream: true });
            const parts = buffer.split('\n\n');
            buffer = parts.pop();
            for (const part of parts) {
                const line = part.split('\n').find((l) => l.startsWith('data: '));
                if (!line) continue;
                let event;
                try {
                    event = JSON.parse(line.slice(6));
                } catch {
                    continue;
                }
                if (event.type === 'done') done = true;
                onEvent(event);
            }
        }
    } catch {
        // The connection broke off: the caller reloads the chat
    }
    return done;
};

/** The file needs the JWT, so a plain link would not do: fetched as a blob and saved */
export const downloadFile = async (file) => {
    let res;
    try {
        res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}${file.url}`, { headers: headers(false) });
    } catch {
        throw new StudentApiError(0, { error: 'network' });
    }
    if (!res.ok) throw new StudentApiError(res.status, await readJson(res));
    const href = URL.createObjectURL(await res.blob());
    const link = document.createElement('a');
    link.href = href;
    link.download = file.name || `ish.${file.file}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
};

// ---------- cards (shared with subscriptions) ----------
export const fetchCards = () =>
    request('cards/', { base: CARDS_BASE }).then((d) => (Array.isArray(d) ? d : d?.results || d?.cards || []));
