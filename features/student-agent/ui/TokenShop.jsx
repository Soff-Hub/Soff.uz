import React, { useEffect, useState } from 'react';
import { Modal, Skeleton } from 'antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BeatLoader } from 'react-spinners';
import { FaRegCreditCard } from 'react-icons/fa6';
import { MdAdd, MdCheckCircle } from 'react-icons/md';
import { addPeriodToThousands } from '~/features/account/ui/price-formatter';
import { AddCardModal, getCardId, getLast4 } from '~/features/platform-subscription/ui/BillingCards';
import { checkout, fetchCards, fetchPlans } from '../api';
import { PAYMENT_QUERY_PARAM, PAYMENT_STORAGE_KEY, PLANS_QUERY_KEY, STUDENT_PAGE_PATH, TOKENS_QUERY_KEY, errorText } from '../model';
import styles from './TokenShop.module.scss';

const STUDENT_CARDS_KEY = ['student-agent-cards'];

const PROVIDERS = [
    { id: 'card', label: 'Karta', hint: 'Uzcard, Humo' },
    { id: 'click', label: 'Click', hint: 'Click ilovasida' },
    { id: 'payme', label: 'Payme', hint: 'Payme ilovasida' },
];

const som = (value) => `${addPeriodToThousands(value || 0)} so'm`;

// Only soff.uz addresses are accepted; anywhere else (a local build) the live page is the way back
const returnUrl = () => {
    const onSoff = /^(www\.)?soff\.uz$/.test(window.location.hostname);
    const url = new URL(onSoff ? window.location.href : `https://soff.uz${STUDENT_PAGE_PATH}`);
    url.hash = '';
    url.searchParams.set(PAYMENT_QUERY_PARAM, '1');
    return url.toString();
};

/**
 * Token packs and their checkout. `need` comes from a 402 on a card: {missing, balance, plans, generationId};
 * after a purchase that card is confirmed again (`onPaid`, or after Click/Payme, by the payment check).
 */
const TokenShop = ({ open, need, onClose, onPaid }) => {
    const queryClient = useQueryClient();
    const plansQuery = useQuery({ queryKey: PLANS_QUERY_KEY, queryFn: fetchPlans, enabled: open, staleTime: 60 * 1000 });
    const plans = plansQuery.data || need?.plans || [];
    const [planId, setPlanId] = useState(null);
    const [provider, setProvider] = useState('card');
    const [cardId, setCardId] = useState(null);
    const [addingCard, setAddingCard] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [paid, setPaid] = useState(null);

    const cardsQuery = useQuery({ queryKey: STUDENT_CARDS_KEY, queryFn: fetchCards, enabled: open && provider === 'card' });
    const cards = cardsQuery.data || [];

    useEffect(() => {
        if (!open) return;
        setProvider('card');
        setError(null);
        setPaid(null);
        setPlanId(null);
    }, [open]);

    // The smallest pack that covers what is missing, else the popular one, else the first
    useEffect(() => {
        if (!open || planId != null || !plans.length) return;
        const covering = need?.missing ? plans.filter((p) => p.tokens >= need.missing).sort((a, b) => a.amount - b.amount)[0] : null;
        setPlanId((covering || plans.find((p) => p.is_popular) || plans[0]).id);
    }, [open, plans, planId, need]);

    useEffect(() => {
        if (!cards.length) return setCardId(null);
        setCardId((current) => {
            if (current != null && cards.some((c) => getCardId(c) === current)) return current;
            return getCardId(cards.find((c) => c.is_default) || cards[0]);
        });
    }, [cards]);

    const plan = plans.find((p) => p.id === planId) || null;

    const pay = async () => {
        if (loading || !plan) return;
        if (provider === 'card' && cardId == null) return setError("To'lov uchun karta qo'shing");
        setLoading(true);
        setError(null);
        try {
            const body = { plan: plan.id, provider };
            if (provider === 'card') body.card = cardId;
            else body.return_url = returnUrl();
            const data = await checkout(body);
            if (provider === 'card') {
                queryClient.setQueryData(TOKENS_QUERY_KEY, { balance: data.balance });
                queryClient.invalidateQueries({ queryKey: ['student-agent-operations'] });
                setPaid(data);
                return;
            }
            if (!data?.url) return setError("To'lov sahifasini ochib bo'lmadi. Qaytadan urinib ko'ring.");
            sessionStorage.setItem(
                PAYMENT_STORAGE_KEY,
                JSON.stringify({ id: data.id, tokens: data.tokens, generationId: need?.generationId ?? null, startedAt: Date.now() })
            );
            window.location.href = data.url;
        } catch (err) {
            const fields = err?.data || {};
            if (Array.isArray(fields.plan)) {
                queryClient.invalidateQueries({ queryKey: PLANS_QUERY_KEY });
                setError(fields.plan[0]);
            } else if (Array.isArray(fields.card)) setError(fields.card[0]);
            else if (Array.isArray(fields.return_url)) setError("To'lov manzili noto'g'ri. Qaytadan urinib ko'ring.");
            else if (err?.code === 'busy') setError("To'lov allaqachon jarayonda, biroz kuting");
            else setError(err?.code === 'payment_failed' ? err.text || "To'lov amalga oshmadi" : errorText(err));
        } finally {
            setLoading(false);
        }
    };

    const renderPlans = () => {
        if (plansQuery.isLoading && !plans.length) return <Skeleton active paragraph={{ rows: 3 }} title={false} />;
        if (!plans.length) return <p className={styles.empty}>Hozircha sotuvda token paketlari yo'q.</p>;
        return (
            <div className={styles.plans} role="radiogroup" aria-label="Token paketi">
                {plans.map((p) => {
                    const selected = p.id === planId;
                    return (
                        <button
                            key={p.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            className={`${styles.plan} ${selected ? styles.planSelected : ''}`}
                            onClick={() => setPlanId(p.id)}>
                            <span className={styles.planHead}>
                                <strong>{p.name}</strong>
                                {p.is_popular && <span className={styles.popular}>Ommabop</span>}
                            </span>
                            <span className={styles.planTokens}>{addPeriodToThousands(p.tokens)} token</span>
                            <span className={styles.planPrice}>
                                {p.discount > 0 && <s>{som(p.price)}</s>}
                                <b>{som(p.amount)}</b>
                                {p.discount > 0 && <em>−{p.discount}%</em>}
                            </span>
                            {p.description && <span className={styles.planNote}>{p.description}</span>}
                        </button>
                    );
                })}
            </div>
        );
    };

    const renderCards = () => {
        if (cardsQuery.isLoading) return <Skeleton active paragraph={{ rows: 1 }} title={false} />;
        if (cardsQuery.isError) {
            return (
                <p className={styles.error}>
                    Kartalarni yuklab bo'lmadi.{' '}
                    <button type="button" className={styles.linkBtn} onClick={() => cardsQuery.refetch()}>
                        Qayta urinish
                    </button>
                </p>
            );
        }
        return (
            <div className={styles.cards}>
                {cards.map((card) => {
                    const id = getCardId(card);
                    const selected = id === cardId;
                    return (
                        <button
                            key={id}
                            type="button"
                            className={`${styles.cardOption} ${selected ? styles.cardSelected : ''}`}
                            onClick={() => setCardId(id)}>
                            <FaRegCreditCard />
                            <span>•••• {getLast4(card)}</span>
                            {selected && <MdCheckCircle className={styles.check} />}
                        </button>
                    );
                })}
                <button type="button" className={styles.addCard} onClick={() => setAddingCard(true)}>
                    <MdAdd /> Karta qo'shish
                </button>
            </div>
        );
    };

    const renderPaid = () => (
        <div className={styles.paid}>
            <MdCheckCircle className={styles.paidIcon} aria-hidden />
            <h3>Tokenlar qo'shildi: +{addPeriodToThousands(paid.tokens)}</h3>
            <p>Balans: {addPeriodToThousands(paid.balance)} token</p>
            {need?.generationId ? (
                <button type="button" className={styles.submit} onClick={() => onPaid?.(paid)}>
                    Ishni tasdiqlashga qaytish
                </button>
            ) : (
                <button type="button" className={styles.submit} onClick={onClose}>
                    Yopish
                </button>
            )}
        </div>
    );

    return (
        <>
            <Modal
                open={open}
                centered
                footer={null}
                width={480}
                destroyOnClose
                maskClosable={!loading}
                onCancel={loading ? undefined : onClose}
                title={paid ? null : 'Token sotib olish'}>
                {paid ? (
                    renderPaid()
                ) : (
                    <div className={styles.body}>
                        {need?.missing != null && (
                            <p className={styles.need}>
                                Bu ish uchun yana <b>{need.missing} token</b> kerak
                                {need.balance != null ? `, balansda ${need.balance} ta bor` : ''}. Paket sotib oling,
                                keyin o'sha kartochka tasdiqlanadi.
                            </p>
                        )}
                        {renderPlans()}
                        {plans.length > 0 && (
                            <>
                                <div className={styles.providers} role="radiogroup" aria-label="To'lov usuli">
                                    {PROVIDERS.map((item) => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            role="radio"
                                            aria-checked={provider === item.id}
                                            className={`${styles.provider} ${provider === item.id ? styles.providerSelected : ''}`}
                                            onClick={() => {
                                                setProvider(item.id);
                                                setError(null);
                                            }}>
                                            <strong>{item.label}</strong>
                                            <span>{item.hint}</span>
                                        </button>
                                    ))}
                                </div>
                                {provider === 'card' && renderCards()}
                                {error && <p className={styles.error}>{error}</p>}
                                <button type="button" className={styles.submit} disabled={loading || !plan} onClick={pay}>
                                    {loading ? <BeatLoader color="#fff" size={8} /> : plan ? `${som(plan.amount)} to'lash` : "To'lash"}
                                </button>
                                <p className={styles.note}>Bir martalik to'lov: kartadan avtomatik yechilmaydi.</p>
                            </>
                        )}
                    </div>
                )}
            </Modal>
            <AddCardModal
                open={addingCard}
                useForSubscription={false}
                onClose={() => setAddingCard(false)}
                onAdded={() => queryClient.invalidateQueries({ queryKey: STUDENT_CARDS_KEY })}
            />
        </>
    );
};

export default TokenShop;
