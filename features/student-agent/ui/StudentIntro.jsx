import React from 'react';
import { Skeleton } from 'antd';
import {
    RiArrowRightLine,
    RiCheckboxCircleLine,
    RiDownload2Line,
    RiFileTextLine,
    RiGraduationCapLine,
    RiPresentationLine,
    RiRefund2Line,
    RiTimeLine,
} from 'react-icons/ri';
import { addPeriodToThousands } from '~/features/account/ui/price-formatter';
import styles from './StudentAgent.module.scss';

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

const som = (value) => `${addPeriodToThousands(value || 0)} so‘m`;

/**
 * The agent's page before the chat: what it writes, how, and what tokens cost. `plans` is null while
 * they cannot be read (a guest: the packs need a signed-in user).
 */
const StudentIntro = ({ plans, plansLoading, startLabel, onStart, onBuy }) => (
    <div className={styles.about}>
        <section className={`${styles.panel} ${styles.aboutHero}`}>
            <div className={styles.aboutHeroText}>
                <h2 className={styles.aboutTitle}>O‘quv ishingizni chatda buyurtma qiling</h2>
                <p className={styles.aboutLead}>
                    Referat, kurs ishi, taqdimot va boshqa ishlar. Yordamchi talablarni so‘raydi, narxini oldindan
                    ko‘rsatadi, tasdiqlaganingizdan so‘ng tayyor faylni beradi.
                </p>
                <div className={styles.aboutActions}>
                    <button type="button" className={styles.primary} onClick={onStart}>
                        {startLabel} <RiArrowRightLine aria-hidden />
                    </button>
                    <a href="#student-prices" className={styles.secondary}>
                        Narxlar
                    </a>
                </div>
            </div>
            <ul className={styles.aboutFacts}>
                <li>
                    <RiTimeLine aria-hidden /> Odatda bir necha daqiqada tayyor
                </li>
                <li>
                    <RiDownload2Line aria-hidden /> Word, PDF yoki PowerPoint fayl
                </li>
                <li>
                    <RiRefund2Line aria-hidden /> Ish chiqmasa, tokenlar o‘zi qaytadi
                </li>
                <li>
                    <RiCheckboxCircleLine aria-hidden /> Tasdiqlamaguningizcha hech narsa yechilmaydi
                </li>
            </ul>
        </section>

        <section className={styles.panel} aria-labelledby="student-steps">
            <h2 id="student-steps" className={styles.h2}>
                Qanday ishlaydi
            </h2>
            <ol className={styles.aboutSteps}>
                {STEPS.map((step, i) => (
                    <li key={step.title}>
                        <span className={styles.aboutStepNum}>{i + 1}</span>
                        <div>
                            <h3>{step.title}</h3>
                            <p>{step.text}</p>
                        </div>
                    </li>
                ))}
            </ol>
        </section>

        <section className={styles.panel} aria-labelledby="student-works">
            <h2 id="student-works" className={styles.h2}>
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
            <p className={styles.muted}>O‘zbek, rus, ingliz va boshqa tillarda. Ishni qaysi tilda yozishni chatda aytasiz.</p>
        </section>

        <section id="student-prices" className={styles.panel} aria-labelledby="student-prices-title">
            <h2 id="student-prices-title" className={styles.h2}>
                Narxlar
            </h2>
            <p className={styles.muted} style={{ marginTop: -4, marginBottom: 12 }}>
                Ishlar tokenga buyurtma qilinadi. Har bir ishning narxi hajmiga qarab, kartochkada tasdiqlashdan oldin
                ko‘rinadi. Tokenlar paket bilan sotib olinadi.
            </p>
            {plansLoading ? (
                <Skeleton active paragraph={{ rows: 2 }} title={false} />
            ) : plans === null ? (
                <p className={styles.muted}>Token paketlari hisobingizga kirgandan keyin ko‘rinadi.</p>
            ) : plans.length === 0 ? (
                <p className={styles.muted}>Hozircha sotuvda token paketlari yo‘q.</p>
            ) : (
                <div className={styles.aboutPlans}>
                    {plans.map((p) => (
                        <button key={p.id} type="button" className={styles.aboutPlan} onClick={() => onBuy(p)}>
                            <span className={styles.aboutPlanHead}>
                                <strong>{p.name}</strong>
                                {p.is_popular && <span className={styles.aboutPopular}>Ommabop</span>}
                            </span>
                            <span className={styles.aboutPlanTokens}>
                                {addPeriodToThousands(p.tokens)} <small>token</small>
                            </span>
                            <span className={styles.aboutPlanPrice}>
                                {p.discount > 0 && <s>{som(p.price)}</s>} <b>{som(p.amount)}</b>
                                {p.discount > 0 && <em>−{p.discount}%</em>}
                            </span>
                            {p.description && <span className={styles.muted}>{p.description}</span>}
                        </button>
                    ))}
                </div>
            )}
        </section>

        <div className={styles.aboutBottom}>
            <RiGraduationCapLine aria-hidden />
            <span>Mavzuni yozing, qolganini yordamchi so‘raydi.</span>
            <button type="button" className={styles.primary} onClick={onStart}>
                {startLabel} <RiArrowRightLine aria-hidden />
            </button>
        </div>
    </div>
);

export default StudentIntro;
