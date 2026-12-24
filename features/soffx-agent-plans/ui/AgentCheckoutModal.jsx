import React, { useEffect, useState } from 'react';
import { Modal, Skeleton } from 'antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BeatLoader } from 'react-spinners';
import { FaRegCreditCard } from 'react-icons/fa6';
import { MdAdd, MdCheckCircle } from 'react-icons/md';
import { addPeriodToThousands } from '~/features/account/ui/price-formatter';
import { fetchCards, getErrorMessage } from '~/features/platform-subscription/api';
import { AddCardModal, CARDS_QUERY_KEY, getCardId, getLast4 } from '~/features/platform-subscription/ui/BillingCards';
import { buyAgentPlan, notifySoffxOfPurchase } from '../api';
import { AGENT_PRICES_QUERY_KEY, PAYMENT_QUERY_PARAM, PERIOD_YEAR, agentPlansQueryKey, planAmount } from '../model';
import AgentPaidView from './AgentPaidView';
import styles from './AgentCheckoutModal.module.scss';

const PROVIDERS = [
    { id: 'card', label: 'Karta', hint: 'Uzcard, Humo' },
    { id: 'click', label: 'Click', hint: 'Click ilovasida' },
    { id: 'payme', label: 'Payme', hint: 'Payme ilovasida' },
];

const som = (value) => `${addPeriodToThousands(value || 0)} so'm`;

// The page the user comes back to after Click or Payme. The mark tells it to look the purchase up;
// the purchase id itself waits in sessionStorage (the id is only known after buy/ answers).
const buildReturnUrl = () => {
    const url = new URL(window.location.href);
    url.hash = '';
    url.searchParams.set(PAYMENT_QUERY_PARAM, '1');
    return url.toString();
};

// `plan` is a tariff (`plans/`), or with `byAgent` the agent's one price (`agents/`): then the body names
// the agent instead of a tariff, there is no yearly option, and no credits come (Support spends none).
const AgentCheckoutModal = ({ open, agent, agentKey, plan, period, onClose }) => {
    const queryClient = useQueryClient();
    const [provider, setProvider] = useState('card');
    const [cardId, setCardId] = useState(null);
    const [addingCard, setAddingCard] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [purchase, setPurchase] = useState(null);

    const cardsQuery = useQuery({
        queryKey: CARDS_QUERY_KEY,
        queryFn: fetchCards,
        enabled: open && provider === 'card',
    });
    const cards = cardsQuery.data || [];

    useEffect(() => {
        if (!open) return;
        setProvider('card');
        setError(null);
        setPurchase(null);
    }, [open]);

    // Preselect the default card, or the first one; keep the user's pick while it still exists.
    useEffect(() => {
        if (!cards.length) {
            setCardId(null);
            return;
        }
        setCardId((current) => {
            if (current != null && cards.some((card) => getCardId(card) === current)) return current;
            const preferred = cards.find((card) => card.is_default) || cards[0];
            return getCardId(preferred);
        });
    }, [cards]);

    if (!plan) return null;

    const byAgent = Boolean(plan.byAgent);
    const isYear = !byAgent && period === PERIOD_YEAR;
    const amount = byAgent ? plan.price : planAmount(plan, period);
    const days = plan.duration_days || 30;

    const handlePay = async () => {
        if (loading) return;
        if (provider === 'card' && cardId == null) {
            setError("To'lov uchun karta qo'shing");
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const body = byAgent ? { agent: agentKey, provider } : { plan: plan.id, period, provider };
            if (provider === 'card') body.card = cardId;
            else body.return_url = buildReturnUrl();
            const data = await buyAgentPlan(body);
            if (provider === 'card') {
                setPurchase(data);
                // Soffx resumes what the term had stopped on the user's next request to it
                notifySoffxOfPurchase();
                return;
            }
            if (!data?.url) {
                setError("To'lov sahifasini ochib bo'lmadi. Qaytadan urinib ko'ring.");
                return;
            }
            sessionStorage.setItem(
                PAYMENT_QUERY_PARAM,
                JSON.stringify({ id: data.id ?? null, agent: agentKey, startedAt: Date.now() })
            );
            window.location.href = data.url;
        } catch (err) {
            const planErrors = err?.response?.data?.plan;
            if (Array.isArray(planErrors) && planErrors.length) {
                // Taken off sale or not found: reload the tariffs so the card shows what's on sale.
                queryClient.invalidateQueries({ queryKey: agentPlansQueryKey(agentKey) });
            }
            if (byAgent && Array.isArray(err?.response?.data?.agent)) {
                // The price changed or the agent was taken off sale
                queryClient.invalidateQueries({ queryKey: AGENT_PRICES_QUERY_KEY });
            }
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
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
                            className={`${styles.cardOption} ${selected ? styles.cardOptionSelected : ''}`}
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

    const renderForm = () => (
        <>
            <div className={styles.summary}>
                <div className={styles.summaryRow}>
                    <span>{byAgent ? agent.name : `${agent.name} · ${plan.name}`}</span>
                    <span>{byAgent ? `${days} kun` : isYear ? '12 oy' : '1 oy'}</span>
                </div>
                {!byAgent && plan.credits > 0 && (
                    <div className={styles.summaryRow}>
                        <span>Kreditlar</span>
                        <span>{addPeriodToThousands(plan.credits)} kredit / oy</span>
                    </div>
                )}
                {isYear && plan.yearly_discount > 0 && (
                    <div className={styles.summaryRow}>
                        <span>Yillik chegirma</span>
                        <span>−{plan.yearly_discount}%</span>
                    </div>
                )}
                <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
                    <span>To'lov</span>
                    <strong>{som(amount)}</strong>
                </div>
                <p className={styles.summaryNote}>
                    {byAgent
                        ? `Agent ${days} kunga ochiladi. Avtojavoblar kredit sarflamaydi.`
                        : !(plan.credits > 0)
                        ? `Agent ${isYear ? '365' : '30'} kunga ochiladi.`
                        : isYear
                        ? "Agent 365 kunga ochiladi. Birinchi oy kreditlari to'lovdan so'ng darhol, keyingilari har 30 kunda tushadi."
                        : "Agent 30 kunga ochiladi, kreditlar to'lovdan so'ng darhol tushadi."}
                </p>
            </div>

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

            <button type="button" className={styles.submitBtn} disabled={loading} onClick={handlePay}>
                {loading ? <BeatLoader color="#fff" size={8} /> : `${som(amount)} to'lash`}
            </button>
            <p className={styles.note}>
                Bir martalik to'lov: avtomatik yechilmaydi. Agent allaqachon ochiq bo'lsa, yangi kunlar joriy
                muddat tugaganidan keyin boshlanadi.
            </p>
        </>
    );

    return (
        <>
            <Modal
                open={open}
                centered
                footer={null}
                width={440}
                destroyOnClose
                maskClosable={!loading}
                onCancel={loading ? undefined : onClose}
                title={purchase ? null : byAgent ? "To'lovni rasmiylashtirish" : 'Tarifni rasmiylashtirish'}>
                {purchase ? (
                    <AgentPaidView
                        agent={agent}
                        agentKey={agentKey}
                        purchase={purchase}
                        planName={byAgent ? null : plan.name}
                        onClose={onClose}
                    />
                ) : (
                    renderForm()
                )}
            </Modal>
            <AddCardModal
                open={addingCard}
                onClose={() => setAddingCard(false)}
                onAdded={() => queryClient.invalidateQueries({ queryKey: CARDS_QUERY_KEY })}
            />
        </>
    );
};

export default AgentCheckoutModal;
