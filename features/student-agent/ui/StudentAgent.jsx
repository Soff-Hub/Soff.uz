import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Skeleton } from 'antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BeatLoader } from 'react-spinners';
import {
    RiAddLine,
    RiArrowUpLine,
    RiChat3Line,
    RiCheckboxCircleLine,
    RiCloseCircleLine,
    RiCoinsLine,
    RiFileList3Line,
    RiGraduationCapLine,
    RiInformationLine,
    RiRefreshLine,
} from 'react-icons/ri';
import AuthModal from '~/features/auth/ui/auth-modal';
import { addPeriodToThousands } from '~/features/account/ui/price-formatter';
import { useIsLoggedIn } from '~/features/platform-subscription/model';
import {
    StudentApiError,
    confirmGeneration,
    createChat,
    currentUserId,
    fetchChat,
    fetchGenerations,
    fetchOperations,
    fetchPlans,
    fetchTokens,
    sendMessage,
} from '../api';
import {
    GENERATIONS_QUERY_KEY,
    OPERATIONS_QUERY_KEY,
    OPERATION_LABELS,
    PLANS_QUERY_KEY,
    PAYMENT_QUERY_PARAM,
    PAYMENT_STORAGE_KEY,
    TOKENS_QUERY_KEY,
    errorText,
    eventLine,
    formatDate,
    isActiveWork,
    readLastChat,
    saveLastChat,
} from '../model';
import { renderMarkdown } from '../markdown';
import TokenShop from './TokenShop';
import StudentIntro, { STUDENT_IMAGE } from './StudentIntro';
import layout from '~/widgets/support-agent/style.module.scss';
import WorkCard from './WorkCard';
import styles from './StudentAgent.module.scss';

const MAX_TEXT = 4000;
const POLL_MS = 7000;
const POLL_DELAYED_MS = 60000;
const RECOVER_MS = 4000;
const RECOVER_GIVE_UP_MS = 6.5 * 60 * 1000;
const PAYMENT_POLL_MS = 3000;
const PAYMENT_POLL_TRIES = 20;

const EXAMPLES = [
    'Suv resurslari haqida 15 betlik referat kerak',
    'Marketing asoslari bo‘yicha taqdimot, 12 slayd',
    'Iqtisodiyot fanidan kurs ishi yozib bering',
];

// Every work in the chat in its current state, keyed by id (the same work can sit in two messages)
const worksIn = (messages) => {
    const map = new Map();
    messages.forEach((m) => m.generation && map.set(m.generation.id, m.generation));
    return map;
};

const replaceWork = (messages, generation) =>
    messages.map((m) => (m.generation && m.generation.id === generation.id ? { ...m, generation } : m));

/** The section's door: who may see it (student_agent_frontend.md, 1.1) */
const accessOf = (query) => {
    if (query.isSuccess) return 'open';
    const err = query.error;
    if (!err) return 'loading';
    if (err.code === 'disabled' || err.code === 'not_allowed') return 'closed';
    if (err.auth) return err.status === 403 && /tasdiqlangan/i.test(err.text) ? 'unverified' : 'login';
    return 'error';
};

const StudentAgent = () => {
    const router = useRouter();
    const queryClient = useQueryClient();
    const isLoggedIn = useIsLoggedIn();
    const [authOpen, setAuthOpen] = useState(false);
    // `about` first for someone new; whoever has a chat already lands in it
    const [tab, setTab] = useState(null);

    const tokensQuery = useQuery({
        queryKey: TOKENS_QUERY_KEY,
        queryFn: fetchTokens,
        enabled: isLoggedIn,
        retry: (count, err) => count < 2 && !(err instanceof StudentApiError && err.status && err.status < 500),
    });
    const access = isLoggedIn ? accessOf(tokensQuery) : 'guest';
    const plansQuery = useQuery({ queryKey: PLANS_QUERY_KEY, queryFn: fetchPlans, enabled: access === 'open', staleTime: 60 * 1000 });
    useEffect(() => {
        if (access === 'open' && tab === null) setTab(readLastChat(currentUserId()) ? 'chat' : 'about');
    }, [access, tab]);
    const balance = tokensQuery.data?.balance ?? null;
    const refreshBalance = useCallback(() => {
        queryClient.invalidateQueries({ queryKey: TOKENS_QUERY_KEY });
        queryClient.invalidateQueries({ queryKey: OPERATIONS_QUERY_KEY });
        queryClient.invalidateQueries({ queryKey: GENERATIONS_QUERY_KEY });
    }, [queryClient]);

    // ---------- the chat ----------
    const [chatId, setChatId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [chatState, setChatState] = useState('idle'); // idle | loading | ready | error
    const [streaming, setStreaming] = useState(null); // {text, generation, typing}
    const [recovering, setRecovering] = useState(false);
    const [sendError, setSendError] = useState(null);
    const [draft, setDraft] = useState('');
    const [confirming, setConfirming] = useState(null);
    const [notices, setNotices] = useState({}); // generation id → text
    const [shop, setShop] = useState(null); // {need} when open
    const [highlight, setHighlight] = useState(null);
    const listRef = useRef(null);
    const abortRef = useRef(null);
    const prevWorks = useRef(new Map());

    const scrollDown = useCallback((smooth = true) => {
        requestAnimationFrame(() => {
            const el = listRef.current;
            if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
        });
    }, []);

    const loadChat = useCallback(
        async (id, { quiet = false } = {}) => {
            const chat = await fetchChat(id);
            setMessages(chat.messages || []);
            if (!quiet) scrollDown(false);
            return chat;
        },
        [scrollDown]
    );

    // Open the last chat, else the one of the newest work, else a new one
    const openInitialChat = useCallback(async () => {
        setChatState('loading');
        const userId = currentUserId();
        const tryOpen = async (id) => {
            try {
                await loadChat(id);
                setChatId(id);
                saveLastChat(userId, id);
                return true;
            } catch (err) {
                if (err?.code === 'not_found' || err?.status === 404) return false;
                throw err;
            }
        };
        try {
            const saved = readLastChat(userId);
            if (saved && (await tryOpen(saved))) return setChatState('ready');
            const works = await fetchGenerations().catch(() => []);
            if (works[0]?.chat_id && (await tryOpen(works[0].chat_id))) return setChatState('ready');
            const { id } = await createChat();
            setChatId(id);
            setMessages([]);
            saveLastChat(userId, id);
            setChatState('ready');
        } catch {
            setChatState('error');
        }
    }, [loadChat]);

    useEffect(() => {
        if (access === 'open' && tab === 'chat' && chatState === 'idle') openInitialChat();
    }, [access, tab, chatState, openInitialChat]);

    useEffect(() => () => abortRef.current?.abort(), []);

    const openChat = async (id) => {
        if (streaming) return;
        setTab('chat');
        if (id === chatId) return scrollDown(false);
        setChatState('loading');
        try {
            await loadChat(id);
            setChatId(id);
            saveLastChat(currentUserId(), id);
            setNotices({});
            setChatState('ready');
        } catch {
            setChatState('error');
        }
    };

    const newChat = async () => {
        if (streaming || recovering) return;
        try {
            const { id } = await createChat();
            setChatId(id);
            setMessages([]);
            setNotices({});
            setSendError(null);
            saveLastChat(currentUserId(), id);
            setTab('chat');
            setChatState('ready');
        } catch (err) {
            setSendError(errorText(err));
        }
    };

    // ---------- polling: works in progress, a broken-off answer ----------
    const works = useMemo(() => worksIn(messages), [messages]);
    const activeWorks = [...works.values()].filter(isActiveWork);
    const pollEvery = activeWorks.length ? (activeWorks.every((g) => g.error === 'delayed') ? POLL_DELAYED_MS : POLL_MS) : null;

    useEffect(() => {
        if (!chatId || !pollEvery || recovering || streaming) return undefined;
        let timer;
        const tick = async () => {
            if (document.visibilityState === 'visible') await loadChat(chatId, { quiet: true }).catch(() => undefined);
            timer = setTimeout(tick, pollEvery);
        };
        timer = setTimeout(tick, pollEvery);
        const onVisible = () => {
            if (document.visibilityState !== 'visible') return;
            clearTimeout(timer);
            tick();
        };
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            clearTimeout(timer);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [chatId, pollEvery, recovering, streaming, loadChat]);

    // A work that finished or came back to `pending` changes the balance
    useEffect(() => {
        let changed = false;
        works.forEach((g, id) => {
            const before = prevWorks.current.get(id);
            if (before && isActiveWork(before) && !isActiveWork(g)) changed = true;
        });
        prevWorks.current = works;
        if (changed) refreshBalance();
    }, [works, refreshBalance]);

    // After a broken stream or a 409 busy: wait for the saved answer, at most ~6 minutes
    const recover = useCallback(
        async (id) => {
            setRecovering(true);
            const started = Date.now();
            try {
                for (;;) {
                    let chat = null;
                    try {
                        chat = await fetchChat(id);
                        setMessages(chat.messages || []);
                    } catch {
                        // keep trying
                    }
                    const last = chat?.messages?.[chat.messages.length - 1];
                    if (chat && last?.role !== 'user') break;
                    if (Date.now() - started > RECOVER_GIVE_UP_MS) break;
                    await new Promise((r) => setTimeout(r, RECOVER_MS));
                }
            } finally {
                setRecovering(false);
                scrollDown();
            }
        },
        [scrollDown]
    );

    const send = async (raw) => {
        const text = (raw ?? draft).trim();
        if (!text || !chatId || streaming || recovering) return;
        if (text.length > MAX_TEXT) return setSendError(errorText('bad_text'));
        setSendError(null);
        if (raw == null) setDraft('');
        const localId = `local-${Date.now()}`;
        setMessages((prev) => [...prev, { id: localId, role: 'user', text, error: null, generation: null, created_at: null }]);
        setStreaming({ text: '', generation: null, typing: true });
        scrollDown();

        const ctrl = new AbortController();
        abortRef.current = ctrl;
        let streamError = null;
        let finalMessage = null;
        try {
            const done = await sendMessage(
                chatId,
                text,
                (ev) => {
                    if (ev.type === 'start') {
                        setMessages((prev) => prev.map((m) => (m.id === localId ? { ...m, id: ev.message_id } : m)));
                    } else if (ev.type === 'text') {
                        setStreaming((s) => ({ ...s, text: s.text + ev.text, typing: false }));
                        scrollDown();
                    } else if (ev.type === 'tool') {
                        setStreaming((s) => ({ ...s, typing: true }));
                    } else if (ev.type === 'card') {
                        setStreaming((s) => ({ ...s, generation: ev.generation }));
                        scrollDown();
                    } else if (ev.type === 'error') {
                        streamError = ev;
                    } else if (ev.type === 'done') {
                        finalMessage = ev.message;
                    }
                },
                ctrl.signal
            );
            setStreaming(null);
            if (done && finalMessage) {
                // A new card makes the older pending ones `replaced`: the chat says so on reload
                setMessages((prev) => [...prev, finalMessage]);
                if (finalMessage.generation) loadChat(chatId, { quiet: true }).catch(() => undefined);
                if (streamError && !finalMessage.error) setSendError(errorText(streamError.error));
                scrollDown();
            } else if (!ctrl.signal.aborted) {
                await recover(chatId);
            }
        } catch (err) {
            setStreaming(null);
            if (err?.code === 'busy') {
                setMessages((prev) => prev.filter((m) => m.id !== localId));
                setSendError(errorText(err));
                recover(chatId);
            } else {
                // Not taken: the text goes back to the box
                setMessages((prev) => prev.filter((m) => m.id !== localId));
                if (raw == null) setDraft(text);
                if (err?.code === 'not_found') {
                    setSendError('Suhbat topilmadi. Yangi suhbat boshlang.');
                } else setSendError(errorText(err));
            }
        } finally {
            abortRef.current = null;
        }
    };

    const confirm = async (generation) => {
        if (confirming) return;
        setConfirming(generation.id);
        setNotices((n) => ({ ...n, [generation.id]: null }));
        try {
            const updated = await confirmGeneration(generation.id, generation.token_cost);
            setMessages((prev) => replaceWork(prev, updated));
            setHighlight(null);
            refreshBalance();
        } catch (err) {
            const data = err?.data || {};
            if (err?.code === 'price_changed' && data.generation) {
                setMessages((prev) => replaceWork(prev, data.generation));
                setNotices((n) => ({ ...n, [generation.id]: `${errorText(err)} Yangi narx: ${data.generation.token_cost} token.` }));
            } else if (err?.code === 'not_enough_tokens') {
                setShop({ need: { missing: data.missing, balance: data.balance, plans: data.plans, generationId: generation.id } });
                if (data.balance != null) queryClient.setQueryData(TOKENS_QUERY_KEY, { balance: data.balance });
            } else if (err?.code === 'card_replaced') {
                setNotices((n) => ({ ...n, [generation.id]: errorText(err) }));
                loadChat(chatId, { quiet: true }).catch(() => undefined);
            } else {
                setNotices((n) => ({ ...n, [generation.id]: errorText(err) }));
            }
        } finally {
            setConfirming(null);
        }
    };

    // ---------- back from Click or Payme ----------
    const [payment, setPayment] = useState(null); // {status: checking|paid|waiting, tokens, generationId}
    const checkPayment = useCallback(async () => {
        let pending = null;
        try {
            pending = JSON.parse(sessionStorage.getItem(PAYMENT_STORAGE_KEY) || 'null');
        } catch {
            pending = null;
        }
        if (!pending?.id) return setPayment(null);
        setPayment({ status: 'checking', tokens: pending.tokens, generationId: pending.generationId });
        for (let i = 0; i < PAYMENT_POLL_TRIES; i += 1) {
            try {
                const ops = await fetchOperations();
                const op = ops.find((o) => String(o.purchase_id) === String(pending.id));
                if (op) {
                    sessionStorage.removeItem(PAYMENT_STORAGE_KEY);
                    setPayment({ status: 'paid', tokens: op.amount, generationId: pending.generationId });
                    refreshBalance();
                    if (pending.generationId) {
                        setTab('chat');
                        setHighlight(pending.generationId);
                    }
                    return;
                }
            } catch {
                // keep polling
            }
            await new Promise((r) => setTimeout(r, PAYMENT_POLL_MS));
        }
        setPayment({ status: 'waiting', tokens: pending.tokens, generationId: pending.generationId });
    }, [refreshBalance]);

    useEffect(() => {
        if (!router.isReady || access !== 'open' || router.query[PAYMENT_QUERY_PARAM] == null) return;
        const query = { ...router.query };
        delete query[PAYMENT_QUERY_PARAM];
        router.replace({ pathname: router.pathname, query }, undefined, { shallow: true, scroll: false });
        checkPayment();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.isReady, access]);

    useEffect(() => {
        if (!highlight || chatState !== 'ready') return;
        requestAnimationFrame(() => document.getElementById(`work-${highlight}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    }, [highlight, chatState, messages]);

    // ---------- views ----------
    if (access === 'guest') {
        return (
            <Shell>
                <StudentIntro
                    pageTitle
                    plans={null}
                    startLabel="Kirish va boshlash"
                    onStart={() => setAuthOpen(true)}
                    onBuy={() => setAuthOpen(true)}
                />
                <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onSuccess={() => setAuthOpen(false)} />
            </Shell>
        );
    }
    if (access === 'loading' || (access === 'open' && tab === null)) {
        return (
            <Shell>
                <div className={styles.panel}>
                    <Skeleton active paragraph={{ rows: 6 }} />
                </div>
            </Shell>
        );
    }
    if (access !== 'open') {
        const text =
            access === 'closed'
                ? errorText(tokensQuery.error?.code)
                : access === 'unverified'
                ? tokensQuery.error?.text || 'Faqat tasdiqlangan foydalanuvchilar uchun.'
                : access === 'login'
                ? 'Davom etish uchun hisobingizga qayta kiring.'
                : "Ma'lumotni yuklab bo'lmadi.";
        return (
            <Shell>
                <div className={`${styles.panel} ${styles.closed}`}>
                    <RiGraduationCapLine className={styles.closedIcon} aria-hidden />
                    <h2>Talaba yordamchisi</h2>
                    <p>{text}</p>
                    {access === 'login' && (
                        <button type="button" className={styles.primary} onClick={() => setAuthOpen(true)}>
                            Kirish
                        </button>
                    )}
                    {access === 'error' && (
                        <button type="button" className={styles.secondary} onClick={() => tokensQuery.refetch()}>
                            <RiRefreshLine aria-hidden /> Qayta urinish
                        </button>
                    )}
                    <Link href="/">
                        <a className={styles.back}>Bosh sahifaga</a>
                    </Link>
                </div>
                <AuthModal
                    open={authOpen}
                    onClose={() => setAuthOpen(false)}
                    onSuccess={() => {
                        setAuthOpen(false);
                        tokensQuery.refetch();
                    }}
                />
            </Shell>
        );
    }

    const busy = Boolean(streaming) || recovering;
    const last = messages[messages.length - 1];

    return (
        <Shell>
            <div className={styles.top}>
                <div className={styles.titleBlock}>
                    <span className={styles.logo} aria-hidden>
                        <img src={STUDENT_IMAGE} alt="" width={48} height={48} decoding="async" />
                    </span>
                    <div>
                        <h1 className={styles.h1}>Talaba yordamchisi</h1>
                        <p className={styles.sub}>Referat, kurs ishi, taqdimot va boshqa ishlar: yozing, kartochkani tasdiqlang, fayl tayyor.</p>
                    </div>
                </div>
                <button type="button" className={styles.balance} onClick={() => setShop({ need: null })} aria-label="Token sotib olish">
                    <RiCoinsLine aria-hidden />
                    <span>
                        <b>{balance == null ? '…' : addPeriodToThousands(balance)}</b> token
                    </span>
                    <span className={styles.balanceAdd}>
                        <RiAddLine aria-hidden />
                    </span>
                </button>
            </div>

            {payment && (
                <div className={`${styles.banner} ${payment.status === 'paid' ? styles.bannerOk : ''}`} role="status">
                    {payment.status === 'checking' && (
                        <>
                            <BeatLoader color="#00a44f" size={6} /> To'lov tekshirilmoqda…
                        </>
                    )}
                    {payment.status === 'paid' && (
                        <>
                            <RiCheckboxCircleLine aria-hidden /> Tokenlar hisobingizga tushdi: +{addPeriodToThousands(payment.tokens)}
                            {payment.generationId ? '. Endi kartochkani tasdiqlang.' : ''}
                            <button type="button" className={styles.bannerClose} onClick={() => setPayment(null)} aria-label="Yopish">
                                <RiCloseCircleLine />
                            </button>
                        </>
                    )}
                    {payment.status === 'waiting' && (
                        <>
                            To'lov hali tasdiqlanmadi. To'lagan bo'lsangiz, tokenlar avtomatik tushadi.
                            <button type="button" className={styles.bannerBtn} onClick={checkPayment}>
                                Qayta tekshirish
                            </button>
                        </>
                    )}
                </div>
            )}

            <nav className={styles.tabs} role="tablist" aria-label="Bo'limlar">
                {[
                    { id: 'about', label: 'Haqida', icon: RiInformationLine },
                    { id: 'chat', label: 'Suhbat', icon: RiChat3Line },
                    { id: 'works', label: 'Ishlarim', icon: RiFileList3Line },
                    { id: 'tokens', label: 'Tokenlar', icon: RiCoinsLine },
                ].map(({ id, label, icon: Icon }) => (
                    <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={tab === id}
                        className={`${styles.tab} ${tab === id ? styles.tabActive : ''}`}
                        onClick={() => setTab(id)}>
                        <Icon aria-hidden /> {label}
                    </button>
                ))}
                {tab === 'chat' && (
                    <button type="button" className={styles.newChat} onClick={newChat} disabled={busy} aria-label="Yangi suhbat">
                        <RiAddLine aria-hidden /> <span className={styles.newChatText}>Yangi suhbat</span>
                    </button>
                )}
            </nav>

            {tab === 'chat' && (
                <section className={styles.chat} aria-label="Suhbat">
                    <div className={styles.messages} ref={listRef} aria-live="polite">
                        {chatState === 'loading' && <Skeleton active paragraph={{ rows: 5 }} />}
                        {chatState === 'error' && (
                            <div className={styles.empty}>
                                <p>Suhbatni yuklab bo'lmadi.</p>
                                <button type="button" className={styles.secondary} onClick={openInitialChat}>
                                    <RiRefreshLine aria-hidden /> Qayta urinish
                                </button>
                            </div>
                        )}
                        {chatState === 'ready' && messages.length === 0 && !streaming && (
                            <div className={styles.empty}>
                                <RiGraduationCapLine className={styles.emptyIcon} aria-hidden />
                                <h2>Qanday ish kerak?</h2>
                                <p>Mavzu, hajm va tilni yozing. Yordamchi kerakli narsalarni so'raydi va narxi bilan kartochka ko'rsatadi.</p>
                                <div className={styles.examples}>
                                    {EXAMPLES.map((ex) => (
                                        <button key={ex} type="button" className={styles.example} onClick={() => send(ex)}>
                                            {ex}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                        {chatState === 'ready' &&
                            messages.map((m, i) => (
                                <Message
                                    key={m.id}
                                    message={m}
                                    seen={messages.slice(0, i).some((x) => x.generation?.id === m.generation?.id && x.role === 'assistant')}
                                    onConfirm={confirm}
                                    confirming={confirming}
                                    notices={notices}
                                    highlight={highlight}
                                    canRetry={m === last && m.error === 'interrupted' && !busy}
                                    onRetry={() => {
                                        const prevUser = [...messages].reverse().find((x) => x.role === 'user');
                                        if (prevUser) send(prevUser.text);
                                    }}
                                />
                            ))}
                        {streaming && (
                            <div className={styles.rowLeft}>
                                <div className={styles.assistant}>
                                    {streaming.text ? (
                                        <div className={styles.md} dangerouslySetInnerHTML={{ __html: renderMarkdown(streaming.text) }} />
                                    ) : null}
                                    {streaming.typing && (
                                        <span className={styles.typing} aria-label="Yozmoqda">
                                            <i />
                                            <i />
                                            <i />
                                        </span>
                                    )}
                                    {streaming.generation && <WorkCard generation={streaming.generation} />}
                                </div>
                            </div>
                        )}
                        {recovering && (
                            <p className={styles.recover}>
                                <BeatLoader color="#94a3b8" size={5} /> Javob kutilmoqda…
                            </p>
                        )}
                    </div>

                    <form
                        className={styles.composer}
                        onSubmit={(e) => {
                            e.preventDefault();
                            send();
                        }}>
                        {sendError && (
                            <p className={styles.sendError} role="alert">
                                {sendError}
                            </p>
                        )}
                        <div className={styles.inputRow}>
                            <textarea
                                className={styles.input}
                                value={draft}
                                rows={1}
                                maxLength={MAX_TEXT}
                                placeholder="Masalan: Ekologiya fanidan 20 betlik referat, rus tilida"
                                aria-label="Xabar"
                                disabled={chatState !== 'ready'}
                                onChange={(e) => setDraft(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                                        e.preventDefault();
                                        send();
                                    }
                                }}
                            />
                            <button
                                type="submit"
                                className={styles.sendBtn}
                                disabled={busy || !draft.trim() || chatState !== 'ready'}
                                aria-label="Yuborish">
                                {busy ? <BeatLoader color="#fff" size={5} /> : <RiArrowUpLine />}
                            </button>
                        </div>
                        {draft.length > MAX_TEXT - 300 && (
                            <span className={styles.counter}>
                                {draft.length}/{MAX_TEXT}
                            </span>
                        )}
                    </form>
                </section>
            )}

            {tab === 'about' && (
                <StudentIntro
                    plans={plansQuery.isError ? [] : plansQuery.data ?? []}
                    plansLoading={plansQuery.isLoading}
                    startLabel="Ishni boshlash"
                    onStart={() => {
                        setTab('chat');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onBuy={() => setShop({ need: null })}
                />
            )}
            {tab === 'works' && <Works onOpenChat={openChat} />}
            {tab === 'tokens' && <Tokens balance={balance} onBuy={() => setShop({ need: null })} />}

            <TokenShop
                open={Boolean(shop)}
                need={shop?.need}
                onClose={() => setShop(null)}
                onPaid={() => {
                    const id = shop?.need?.generationId;
                    setShop(null);
                    if (id) {
                        setTab('chat');
                        setHighlight(id);
                    }
                }}
            />
        </Shell>
    );
};

const Shell = ({ children }) => (
    <div className={styles.page}>
        <div className="container">
            <nav className={layout.crumbs} aria-label="Breadcrumb">
                <Link href="/">
                    <a>Bosh sahifa</a>
                </Link>
                <span className={layout.crumbSep}>/</span>
                <Link href="/#agents-market-title">
                    <a>AI agentlar</a>
                </Link>
                <span className={layout.crumbSep}>/</span>
                <span aria-current="page">Talaba yordamchisi</span>
            </nav>
            {children}
        </div>
    </div>
);

const Message = ({ message, seen, onConfirm, confirming, notices, highlight, canRetry, onRetry }) => {
    if (message.role === 'event') {
        const line = eventLine(message.text, message.generation);
        if (!line) return null;
        return (
            <p className={`${styles.event} ${message.text === 'ready' ? styles.eventOk : styles.eventBad}`}>
                {message.text === 'ready' ? <RiCheckboxCircleLine aria-hidden /> : <RiCloseCircleLine aria-hidden />} {line}
            </p>
        );
    }
    if (message.role === 'user') {
        return (
            <div className={styles.rowRight}>
                <div className={styles.user}>{message.text}</div>
            </div>
        );
    }
    const g = message.generation;
    return (
        <div className={styles.rowLeft}>
            <div className={styles.assistant}>
                {message.text ? <div className={styles.md} dangerouslySetInnerHTML={{ __html: renderMarkdown(message.text) }} /> : null}
                {message.error && (
                    <p className={styles.msgError}>
                        {errorText(message.error)}
                        {canRetry && (
                            <button type="button" className={styles.bannerBtn} onClick={onRetry}>
                                Qayta urinish
                            </button>
                        )}
                    </p>
                )}
                {g && !seen && (
                    <div id={`work-${g.id}`} className={highlight === g.id ? styles.highlight : ''}>
                        <WorkCard generation={g} onConfirm={onConfirm} confirming={confirming === g.id} notice={notices[g.id]} />
                    </div>
                )}
            </div>
        </div>
    );
};

const Works = ({ onOpenChat }) => {
    const query = useQuery({
        queryKey: GENERATIONS_QUERY_KEY,
        queryFn: fetchGenerations,
        refetchInterval: (data) => (data?.some(isActiveWork) ? POLL_MS : false),
        refetchIntervalInBackground: false,
    });
    if (query.isLoading) return <div className={styles.panel}><Skeleton active paragraph={{ rows: 4 }} /></div>;
    if (query.isError)
        return (
            <div className={`${styles.panel} ${styles.closed}`}>
                <p>{errorText(query.error)}</p>
                <button type="button" className={styles.secondary} onClick={() => query.refetch()}>
                    <RiRefreshLine aria-hidden /> Qayta urinish
                </button>
            </div>
        );
    const items = query.data || [];
    if (!items.length)
        return (
            <div className={`${styles.panel} ${styles.closed}`}>
                <RiFileList3Line className={styles.closedIcon} aria-hidden />
                <p>Hali tasdiqlangan ish yo'q. Suhbatda kerakli ishni yozing.</p>
            </div>
        );
    return (
        <div className={styles.workList}>
            {items.map((g) => (
                <div key={g.id} className={styles.workItem}>
                    <WorkCard generation={g} compact />
                    <div className={styles.workMeta}>
                        <span>{formatDate(g.created_at)}</span>
                        <button type="button" className={styles.linkBtn} onClick={() => onOpenChat(g.chat_id)}>
                            Suhbatni ochish
                        </button>
                    </div>
                </div>
            ))}
        </div>
    );
};

const Tokens = ({ balance, onBuy }) => {
    const query = useQuery({ queryKey: OPERATIONS_QUERY_KEY, queryFn: fetchOperations });
    return (
        <div className={styles.tokens}>
            <div className={styles.panel}>
                <span className={styles.label}>Balans</span>
                <p className={styles.bigBalance}>
                    {balance == null ? '…' : addPeriodToThousands(balance)} <span>token</span>
                </p>
                <button type="button" className={styles.primary} onClick={onBuy}>
                    <RiAddLine aria-hidden /> Token sotib olish
                </button>
                <p className={styles.muted}>
                    Tokenlar ish tasdiqlanganda yechiladi. Ish bo'lmasa, tokenlar o'zi qaytadi.
                </p>
            </div>
            <div className={styles.panel}>
                <h2 className={styles.h2}>Tarix</h2>
                {query.isLoading && <Skeleton active paragraph={{ rows: 4 }} title={false} />}
                {query.isError && <p className={styles.muted}>{errorText(query.error)}</p>}
                {query.data && !query.data.length && <p className={styles.muted}>Hali amallar yo'q.</p>}
                {query.data?.length > 0 && (
                    <ul className={styles.ops}>
                        {query.data.map((op) => (
                            <li key={op.id} className={styles.op}>
                                <div>
                                    <strong>{OPERATION_LABELS[op.kind] || op.kind}</strong>
                                    {op.title && <span className={styles.opTitle}>{op.title}</span>}
                                    <span className={styles.opDate}>{formatDate(op.created_at)}</span>
                                </div>
                                <div className={styles.opRight}>
                                    <b className={op.amount < 0 ? styles.minus : styles.plus}>
                                        {op.amount > 0 ? '+' : '−'}
                                        {addPeriodToThousands(Math.abs(op.amount))}
                                    </b>
                                    <span>{addPeriodToThousands(op.balance_after)}</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
};

export default StudentAgent;
