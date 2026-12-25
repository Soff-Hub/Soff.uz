import React, { useState } from 'react';
import Link from 'next/link';
import { Modal, Skeleton } from 'antd';
import dayjs from 'dayjs';
import { useQuery } from '@tanstack/react-query';
import {
    RiArrowRightUpLine,
    RiChat3Line,
    RiCheckLine,
    RiContactsBook2Line,
    RiInstagramLine,
    RiNotification3Line,
    RiPhoneLine,
    RiSendPlaneLine,
    RiShieldCheckLine,
} from 'react-icons/ri';
import AuthModal from '~/features/auth/ui/auth-modal';
import { addPeriodToThousands } from '~/features/account/ui/price-formatter';
import { useIsLoggedIn } from '~/features/platform-subscription/model';
import {
    AgentCheckoutModal,
    AgentPaidView,
    PERIOD_MONTH,
    PERIOD_YEAR,
    SUPPORT_AGENT_KEY,
    SUPPORT_APP_URL,
    useAgentPaymentReturn,
    useAgentPlans,
    useAgentPrice,
    planAmount,
    planMonthlyPrice,
} from '~/features/soffx-agent-plans';
import { fetchMyAgents } from '~/features/soffx-agent-plans/api';
import { AGENT_CHAT_URL } from '~/entities/ai-agent/model';
import styles from './style.module.scss';

export const SUPPORT_PAGE_PATH = '/agents/support';
export const SUPPORT_IMAGE = '/static/img/agents/support-bust.webp?v=1';

// The Soff.uz demo of one agent, as on the other agents' pages: the questionnaire records `support`
const SUPPORT_TRIAL_URL = `${AGENT_CHAT_URL}?agent=support&trial=true`;

// What the checkout and the paid view need to know of the agent
const AGENT = { id: 'support', name: 'Support' };

const ABILITIES = [
    {
        icon: RiChat3Line,
        title: 'Kommentlarga javob',
        text: 'Post yoki Reels ostida kalit so‘z yozilsa, kommentga javob beradi va direktga xabar yuboradi.',
    },
    {
        icon: RiSendPlaneLine,
        title: 'Direktga javob',
        text: 'Direktda yoki storyga javobda kalit so‘z kelsa, siz yozgan matnni darhol yuboradi.',
    },
    {
        icon: RiPhoneLine,
        title: 'Telefon raqamini so‘raydi',
        text: 'Javobdan keyin raqamni so‘raydi va mijozga rahmat aytadi.',
    },
    {
        icon: RiContactsBook2Line,
        title: 'Lidlarni yig‘adi',
        text: 'Raqam qoldirganlar bitta ro‘yxatda: kim, qaysi qoida bo‘yicha, qachon. CSV bilan yuklab olinadi.',
    },
    {
        icon: RiNotification3Line,
        title: 'Kerak bo‘lsa sizni chaqiradi',
        text: 'Yangi lid yoki odam bilan gaplashmoqchi bo‘lgan mijoz haqida push va Telegram orqali darhol xabar beradi.',
    },
];

const STEPS = [
    { title: 'Instagram’ni ulang', text: 'Professional (Business yoki Creator) va ochiq akkaunt, bir bosishda.' },
    { title: 'Qoidalarni yozing', text: 'Kalit so‘zlar, qaysi postlar ostida ishlashi va nima deb javob berish.' },
    { title: 'Bot o‘zi ishlaydi', text: 'Kecha-yu kunduz javob beradi, raqamlarni yig‘adi, siz faqat qo‘ng‘iroq qilasiz.' },
];

const formatSom = (value) => `${addPeriodToThousands(value || 0)} so‘m`;

// The user's Support purchase that is still running, from `agents/my/`
const isActive = (item, now = Date.now()) => {
    if (item?.agent !== SUPPORT_AGENT_KEY) return false;
    if (item.status && item.status !== 'paid') return false;
    if (!item.ends_at) return true;
    const end = new Date(item.ends_at).getTime();
    return Number.isNaN(end) || end > now;
};

/**
 * The Support agent: Instagram auto-replies by rules, no AI, no credits. Sold by its one price
 * (`platform-sub/agents/`), not by tariffs: a tariff needs credits. Bought, it opens at /agent/support.
 *
 * Not in the catalogue yet: until Meta approves the app, only accounts added as testers can connect
 * Instagram (docs/soffx_agent_support_frontend_guide.md). The page answers its direct link only.
 */
const SupportAgent = () => {
    const isLoggedIn = useIsLoggedIn();
    const { data: price, isLoading: priceLoading } = useAgentPrice(SUPPORT_AGENT_KEY);
    const myAgents = useQuery({
        queryKey: ['soffx-my-agents'],
        queryFn: fetchMyAgents,
        enabled: isLoggedIn,
        staleTime: 30 * 1000,
    });
    const active = (myAgents.data || []).find((item) => isActive(item));
    const [checkoutOpen, setCheckoutOpen] = useState(false);
    const [authOpen, setAuthOpen] = useState(false);
    const payment = useAgentPaymentReturn({ agentKey: SUPPORT_AGENT_KEY, enabled: isLoggedIn });

    // The admin's tariffs (monthly or yearly) come first; without any, the agent's one price as before
    const { data: plans = [], isLoading: plansLoading } = useAgentPlans(SUPPORT_AGENT_KEY);
    const [period, setPeriod] = useState(PERIOD_MONTH);
    const [selectedPlanId, setSelectedPlanId] = useState(null);
    const hasPlans = plans.length > 0;
    const isYearly = period === PERIOD_YEAR;
    const currentPlan = hasPlans
        ? plans.find((p) => p.id === selectedPlanId) || plans.find((p) => p.is_popular) || plans[0]
        : null;
    const yearlyDiscount = Math.max(0, ...plans.map((p) => p.yearly_discount || 0));
    const oneOffer = price ? { byAgent: true, id: SUPPORT_AGENT_KEY, name: 'Support', price: price.price, duration_days: price.duration_days || 30 } : null;
    const offer = currentPlan || oneOffer;
    const loadingOffer = plansLoading || (!hasPlans && priceLoading);
    const payAmount = currentPlan ? planAmount(currentPlan, period) : oneOffer?.price;

    const handleBuy = () => {
        if (!offer) return;
        if (!isLoggedIn) {
            setAuthOpen(true);
            return;
        }
        setCheckoutOpen(true);
    };

    const endsAt = active?.ends_at ? dayjs(active.ends_at) : null;

    const priceCard = (
        <aside className={styles.priceCard} aria-label="Narx">
            <div className={styles.priceHead}>
                <span className={styles.igMark} aria-hidden>
                    <RiInstagramLine />
                </span>
                <div>
                    <p className={styles.priceName}>Support</p>
                    <p className={styles.priceKind}>Instagram avtojavoblari</p>
                </div>
            </div>

            {loadingOffer ? (
                <Skeleton active paragraph={{ rows: 1 }} title={false} />
            ) : hasPlans ? (
                <div className={styles.tariffs}>
                    <div className={styles.periodToggle} role="radiogroup" aria-label="To‘lov davri">
                        <button
                            type="button"
                            role="radio"
                            aria-checked={!isYearly}
                            onClick={() => setPeriod(PERIOD_MONTH)}
                            className={`${styles.periodBtn} ${!isYearly ? styles.periodBtnOn : ''}`}>
                            Oylik
                        </button>
                        <button
                            type="button"
                            role="radio"
                            aria-checked={isYearly}
                            onClick={() => setPeriod(PERIOD_YEAR)}
                            className={`${styles.periodBtn} ${isYearly ? styles.periodBtnOn : ''}`}>
                            Yillik
                            {yearlyDiscount > 0 && <span className={styles.periodDiscount}>−{yearlyDiscount}%</span>}
                        </button>
                    </div>
                    <div className={styles.planRows} role="radiogroup" aria-label="Tariflar">
                        {plans.map((p) => {
                            const on = currentPlan?.id === p.id;
                            return (
                                <button
                                    key={p.id}
                                    type="button"
                                    role="radio"
                                    aria-checked={on}
                                    onClick={() => setSelectedPlanId(p.id)}
                                    className={`${styles.planRow} ${on ? styles.planRowOn : ''}`}>
                                    <span className={styles.planRadio} aria-hidden />
                                    <span className={styles.planText}>
                                        <span className={styles.planName}>
                                            {p.name}
                                            {p.is_popular && <span className={styles.popular}>Ommabop</span>}
                                        </span>
                                        {on && p.description && <span className={styles.planDesc}>{p.description}</span>}
                                        {on && isYearly && (
                                            <span className={styles.planDesc}>Yiliga {formatSom(p.yearly_price)}, bir martalik to‘lov</span>
                                        )}
                                    </span>
                                    <span className={styles.planPrice}>
                                        <strong>{addPeriodToThousands(planMonthlyPrice(p, period) || 0)}</strong>
                                        <span>so‘m / oy</span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            ) : oneOffer ? (
                <p className={styles.price}>
                    <strong>{formatSom(offer.price)}</strong>
                    <span> / {offer.duration_days} kun</span>
                </p>
            ) : (
                <p className={styles.priceSoon}>Tez orada sotuvda</p>
            )}

            <ul className={styles.includes}>
                <li>
                    <RiCheckLine aria-hidden />{' '}
                    {hasPlans ? 'Komment va direkt uchun qoidalar' : '50 tagacha qoida: komment va direkt uchun'}
                </li>
                <li>
                    <RiCheckLine aria-hidden /> Kredit sarflanmaydi
                </li>
                <li>
                    <RiCheckLine aria-hidden /> Lidlar ro‘yxati va bildirishnomalar
                </li>
            </ul>

            {active ? (
                <>
                    <a href={SUPPORT_APP_URL} className={styles.buyBtn}>
                        Ochish <RiArrowRightUpLine aria-hidden />
                    </a>
                    <p className={styles.priceNote}>
                        {endsAt?.isValid()
                            ? `Agent ${endsAt.format('DD.MM.YYYY')} gacha ochiq. `
                            : 'Agent ochiq. '}
                        <button type="button" className={styles.linkBtn} onClick={handleBuy} disabled={!offer}>
                            Muddatni uzaytirish
                        </button>
                    </p>
                </>
            ) : (
                <>
                    <button type="button" className={styles.buyBtn} onClick={handleBuy} disabled={!offer || loadingOffer}>
                        {loadingOffer
                            ? 'Yuklanmoqda…'
                            : currentPlan
                            ? `${currentPlan.name} tarifini olish`
                            : offer
                            ? `${formatSom(payAmount)} to‘lash`
                            : 'Hozircha sotuvda yo‘q'}
                    </button>
                    {/* The same demo as the other agents': a card is bound, then Support opens for 24 hours */}
                    <a href={SUPPORT_TRIAL_URL} className={styles.trialBtn}>
                        24 soat bepul sinab ko‘rish
                    </a>
                    <p className={styles.trialNote}>Demo uchun karta ulanadi, pul yechilmaydi</p>
                    <p className={styles.priceNote}>
                        {isYearly && currentPlan
                            ? 'Yiliga bir marta to‘lanadi, avtomatik yechilmaydi.'
                            : 'Bir martalik to‘lov, avtomatik yechilmaydi.'}{' '}
                        Muddat tugasa avtojavoblar to‘xtaydi, qoidalar va lidlar saqlanib qoladi.
                    </p>
                </>
            )}
        </aside>
    );

    return (
        <div className={styles.page}>
            <div className="container">
                <nav className={styles.crumbs} aria-label="Breadcrumb">
                    <Link href="/">
                        <a>Bosh sahifa</a>
                    </Link>
                    <span className={styles.crumbSep}>/</span>
                    <Link href="/#agents-market-title">
                        <a>AI agentlar</a>
                    </Link>
                    <span className={styles.crumbSep}>/</span>
                    <span aria-current="page">Support</span>
                </nav>

                <div className={styles.layout}>
                    <div className={styles.main}>
                        <section className={`${styles.hero} ${styles.heroGrid}`}>
                            <div className={styles.portrait}>
                                <img src={SUPPORT_IMAGE} alt="Support" width={132} height={132} decoding="async" />
                            </div>
                            <div>
                                <span className={styles.kind}>
                                    <RiInstagramLine aria-hidden /> Instagram · qoidalar bo‘yicha, AI’siz
                                </span>
                                <h1 className={styles.title}>Instagram’da mijozlarga o‘zi javob beradi</h1>
                                <p className={styles.about}>
                                    Siz kalit so‘zlar va javoblarni yozasiz. Support kommentlarga va direktga javob
                                    beradi, telefon raqamini so‘raydi va lidlarni yig‘adi. Odam kerak bo‘lsa, sizni
                                    chaqiradi.
                                </p>
                            </div>
                        </section>

                        <div className={styles.mobilePrice}>{priceCard}</div>

                        <section className={styles.block} aria-labelledby="support-abilities">
                            <h2 id="support-abilities" className={styles.blockTitle}>
                                Nima qiladi
                            </h2>
                            <div className={styles.abilities}>
                                {ABILITIES.map(({ icon: Icon, title, text }) => (
                                    <div key={title} className={styles.ability}>
                                        <span className={styles.abilityIcon} aria-hidden>
                                            <Icon />
                                        </span>
                                        <h3>{title}</h3>
                                        <p>{text}</p>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className={styles.block} aria-labelledby="support-steps">
                            <h2 id="support-steps" className={styles.blockTitle}>
                                Qanday ishlaydi
                            </h2>
                            <ol className={styles.steps}>
                                {STEPS.map((step, i) => (
                                    <li key={step.title} className={styles.step}>
                                        <span className={styles.stepNum}>{i + 1}</span>
                                        <div>
                                            <h3>{step.title}</h3>
                                            <p>{step.text}</p>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </section>

                        <section className={`${styles.block} ${styles.req}`} aria-labelledby="support-req">
                            <h2 id="support-req" className={styles.blockTitle}>
                                <RiShieldCheckLine aria-hidden /> Ulashdan oldin
                            </h2>
                            <ul>
                                <li>Akkaunt professional bo‘lishi kerak: Business yoki Creator.</li>
                                <li>Akkaunt ochiq bo‘lsin: yopiq akkaunt kommentlarini Instagram yubormaydi.</li>
                                <li>Instagram ilovasida: Sozlamalar → Xabarlar → «Allow access to messages» yoqilgan bo‘lsin.</li>
                            </ul>
                        </section>
                    </div>

                    <div className={styles.side}>{priceCard}</div>
                </div>
            </div>

            <AgentCheckoutModal
                open={checkoutOpen && Boolean(offer)}
                agent={AGENT}
                agentKey={SUPPORT_AGENT_KEY}
                plan={offer}
                period={currentPlan ? period : PERIOD_MONTH}
                onClose={() => {
                    setCheckoutOpen(false);
                    myAgents.refetch();
                }}
            />

            <AuthModal
                open={authOpen}
                onClose={() => setAuthOpen(false)}
                onGoogleSuccessNavigateTo={SUPPORT_PAGE_PATH}
                onSuccess={() => {
                    setAuthOpen(false);
                    setCheckoutOpen(true);
                }}
            />

            {/* Back from Click or Payme: the purchase is looked up in agents/my/ */}
            <Modal
                open={payment.status !== 'idle'}
                centered
                footer={null}
                width={440}
                closable={payment.status !== 'checking'}
                maskClosable={payment.status !== 'checking'}
                onCancel={() => {
                    payment.reset();
                    myAgents.refetch();
                }}>
                {payment.status === 'checking' && (
                    <div className={styles.paymentState}>
                        <Skeleton.Avatar active size={48} shape="circle" />
                        <p>To‘lov tekshirilmoqda…</p>
                    </div>
                )}
                {payment.status === 'paid' && (
                    <AgentPaidView
                        agent={AGENT}
                        agentKey={SUPPORT_AGENT_KEY}
                        purchase={payment.purchase}
                        planName={plans.find((p) => p.id === payment.purchase?.plan)?.name || null}
                        onClose={() => {
                            payment.reset();
                            myAgents.refetch();
                        }}
                    />
                )}
                {payment.status === 'failed' && (
                    <div className={styles.paymentState}>
                        <h3>To‘lov o‘tmadi</h3>
                        <p>{payment.purchase?.error_note || 'Pul yechilmadi. Qaytadan urinib ko‘ring.'}</p>
                    </div>
                )}
                {payment.status === 'timeout' && (
                    <div className={styles.paymentState}>
                        <h3>To‘lov hali tasdiqlanmadi</h3>
                        <p>To‘lov tasdiqlangach agent avtomatik ochiladi. Birozdan so‘ng sahifani yangilang.</p>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default SupportAgent;
