import React, { useState } from 'react';
import { Skeleton } from 'antd';
import {
    RiArrowRightLine,
    RiCheckLine,
    RiFileTextLine,
    RiGraduationCapLine,
    RiPresentationLine,
} from 'react-icons/ri';
import { addPeriodToThousands } from '~/features/account/ui/price-formatter';
import layout from '~/widgets/support-agent/style.module.scss';
import styles from './StudentAgent.module.scss';

export const STUDENT_IMAGE = '/static/img/agents/student-bust.webp?v=1';

// What the agent writes (student_agent_frontend.md, 1.5): size range and the files that come back
const WORKS = [
    { title: 'Referat', size: '10–50 bet', files: 'Word' },
    { title: 'Mustaqil ish', size: '30–100 bet', files: 'Word' },
    { title: 'Kurs ishi', size: '30–100 bet', files: 'Word, PDF' },
    { title: 'Diplom ishi', size: '25–120 bet', files: 'Word' },
    { title: 'Bitiruv malakaviy ishi', size: '25–70 bet', files: 'Word' },
    { title: 'Amaliyot hisoboti', size: '15–30 bet', files: 'Word' },
    { title: 'Laboratoriya ishi', size: '5–25 bet', files: 'Word' },
    { title: 'Ilmiy maqola', size: 'maqola hajmida', files: 'Word' },
    { title: 'Tezis', size: 'tezis hajmida', files: 'Word' },
    { title: 'Taqdimot', size: '10–50 slayd', files: 'PowerPoint, PDF', slides: true },
];

const STEPS = [
    { title: 'Nima kerakligini yozing', text: 'Mavzu, hajm, til. Yetishmagan narsani yordamchi o‘zi so‘raydi: F.I.Sh., guruh, o‘qituvchi.' },
    { title: 'Kartochkani tasdiqlang', text: 'Barcha ma’lumot va narx tokenda ko‘rinadi. O‘zgartirish kerak bo‘lsa, chatga yozasiz.' },
    { title: 'Faylni yuklab oling', text: 'Bir necha daqiqada tayyor fayl shu chatda paydo bo‘ladi. Sahifadan chiqib ketsangiz ham ish davom etadi.' },
];

const INCLUDES = [
    'Odatda bir necha daqiqada tayyor',
    'Word, PDF yoki PowerPoint fayl',
    'Ish chiqmasa, tokenlar o‘zi qaytadi',
    'Tasdiqlamaguningizcha hech narsa yechilmaydi',
];

const som = (value) => `${addPeriodToThousands(value || 0)} so‘m`;

/**
 * The agent's page before the chat, laid out like the other agents' pages (widgets/agent-detail,
 * widgets/support-agent): portrait hero and sections on the left, the token packs in a sticky card on
 * the right. `plans` is null while they cannot be read (a guest: the packs need a signed-in user).
 */
const StudentIntro = ({ plans, plansLoading, startLabel, onStart, onBuy, pageTitle = false }) => {
    // A guest sees no app header above, so the hero's title is the page's h1
    const Title = pageTitle ? 'h1' : 'h2';
    const [pickedId, setPickedId] = useState(null);
    const list = plans || [];
    const picked = list.find((p) => p.id === pickedId) || list.find((p) => p.is_popular) || list[0] || null;

    const priceCard = (
        <aside className={layout.priceCard} aria-label="Narxlar">
            <div className={layout.priceHead}>
                <span className={layout.priceAvatar}>
                    <img src={STUDENT_IMAGE} alt="" width={44} height={44} decoding="async" />
                </span>
                <div>
                    <p className={layout.priceName}>Token paketlari</p>
                    <p className={layout.priceKind}>Ishlar tokenga buyurtma qilinadi</p>
                </div>
            </div>

            {plansLoading ? (
                <div style={{ marginTop: 18 }}>
                    <Skeleton active paragraph={{ rows: 3 }} title={false} />
                </div>
            ) : plans === null ? (
                <p className={layout.priceNote} style={{ marginTop: 18 }}>
                    Token paketlari hisobingizga kirgandan keyin ko‘rinadi. Har bir ishning narxi hajmiga qarab,
                    kartochkada tasdiqlashdan oldin ko‘rinadi.
                </p>
            ) : list.length === 0 ? (
                <p className={layout.priceSoon}>Hozircha sotuvda token paketlari yo‘q</p>
            ) : (
                <div className={layout.tariffs}>
                    <div className={layout.planRows} role="radiogroup" aria-label="Token paketlari">
                        {list.map((p) => {
                            const on = picked?.id === p.id;
                            return (
                                <button
                                    key={p.id}
                                    type="button"
                                    role="radio"
                                    aria-checked={on}
                                    onClick={() => setPickedId(p.id)}
                                    className={`${layout.planRow} ${on ? layout.planRowOn : ''}`}>
                                    <span className={layout.planRadio} aria-hidden />
                                    <span className={layout.planText}>
                                        <span className={layout.planName}>
                                            {p.name}
                                            {p.is_popular && <span className={layout.popular}>Ommabop</span>}
                                        </span>
                                        <span className={layout.planDesc}>{addPeriodToThousands(p.tokens)} token</span>
                                        {on && p.description && <span className={layout.planDesc}>{p.description}</span>}
                                    </span>
                                    <span className={layout.planPrice}>
                                        <strong>{addPeriodToThousands(p.amount || 0)}</strong>
                                        <span>{p.discount > 0 ? `so‘m · −${p.discount}%` : 'so‘m'}</span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            <ul className={layout.includes}>
                {INCLUDES.map((text) => (
                    <li key={text}>
                        <RiCheckLine aria-hidden /> {text}
                    </li>
                ))}
            </ul>

            <button type="button" className={layout.buyBtn} onClick={onStart}>
                {startLabel} <RiArrowRightLine aria-hidden />
            </button>
            {picked && (
                <button type="button" className={layout.trialBtn} onClick={() => onBuy(picked)}>
                    {picked.name} paketini olish · {som(picked.amount)}
                </button>
            )}
            <p className={layout.trialNote}>Chatni boshlash bepul: tokenlar faqat tasdiqlangan ish uchun yechiladi</p>
        </aside>
    );

    return (
        <div className={layout.layout}>
            <div className={layout.main}>
                <section className={`${layout.hero} ${layout.heroGrid}`}>
                    <div className={layout.portrait}>
                        <img src={STUDENT_IMAGE} alt="Talaba yordamchisi" width={132} height={132} decoding="async" />
                    </div>
                    <div>
                        <span className={`${layout.kind} ${layout.kindGreen}`}>
                            <RiGraduationCapLine aria-hidden /> O‘quv ishlari · 24/7 ishlaydi
                        </span>
                        <Title className={layout.title}>O‘quv ishingizni chatda buyurtma qiling</Title>
                        <p className={layout.about}>
                            Referat, kurs ishi, taqdimot va boshqa ishlar. Yordamchi talablarni so‘raydi, narxini
                            oldindan ko‘rsatadi, tasdiqlaganingizdan so‘ng tayyor faylni beradi.
                        </p>
                    </div>
                    <dl className={layout.facts}>
                        <div>
                            <dt>Siz yozasiz</dt>
                            <dd>Mavzu, ish turi, hajm va talablar (F.I.Sh., guruh, o‘qituvchi)</dd>
                        </div>
                        <div>
                            <dt>Siz olasiz</dt>
                            <dd>Tayyor Word, PDF yoki PowerPoint fayl, shu chatda</dd>
                        </div>
                        <div>
                            <dt>Tillar</dt>
                            <dd>O‘zbek, rus, ingliz va boshqa tillar</dd>
                        </div>
                    </dl>
                </section>

                <div className={layout.mobilePrice}>{priceCard}</div>

                <section className={layout.block} aria-labelledby="student-works">
                    <h2 id="student-works" className={layout.blockTitle}>
                        Qaysi ishlarni yozadi
                    </h2>
                    <ul className={styles.aboutWorks}>
                        {WORKS.map((w) => (
                            <li key={w.title}>
                                <span className={styles.workIcon} aria-hidden>
                                    {w.slides ? <RiPresentationLine /> : <RiFileTextLine />}
                                </span>
                                <span className={styles.aboutWorkName}>{w.title}</span>
                                <span className={styles.aboutWorkMeta}>
                                    {w.size} · {w.files}
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className={layout.block} aria-labelledby="student-steps">
                    <h2 id="student-steps" className={layout.blockTitle}>
                        Qanday ishlaydi
                    </h2>
                    <ol className={layout.steps}>
                        {STEPS.map((step, i) => (
                            <li key={step.title} className={layout.step}>
                                <span className={layout.stepNum}>{i + 1}</span>
                                <div>
                                    <h3>{step.title}</h3>
                                    <p>{step.text}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </section>
            </div>

            <div className={layout.side}>{priceCard}</div>
        </div>
    );
};

export default StudentIntro;
