import React from 'react';
import { RiArrowRightUpLine, RiGraduationCapLine, RiInstagramLine } from 'react-icons/ri';
import styles from './style.module.scss';

import { AGENT_APP_URL, AI_AGENTS, agentImage, agentPath } from '~/entities/ai-agent/model';

// Agents outside the marketing team, with no 3D portrait: wide cards under the grid
const MORE_AGENTS = [
    {
        id: 'support',
        href: '/agents/support',
        icon: RiInstagramLine,
        name: 'Support',
        role: 'Instagram’da kommentlarga va direktga o‘zi javob beradi, telefon raqamini so‘raydi',
        skills: ['Avtojavob', 'Lidlar'],
        tone: 'instagram',
    },
    {
        id: 'student',
        href: '/agents/student',
        icon: RiGraduationCapLine,
        name: 'Talaba yordamchisi',
        role: 'Referat, mustaqil ish, kurs ishi va taqdimot: chatda yozing, fayl tayyor',
        skills: ['Referat', 'Kurs ishi', 'Taqdimot'],
        tone: 'student',
    },
];

const AgentsMarket = () => {
    return (
        <section className={styles.section} aria-labelledby="agents-market-title">
            <div className={styles.containerFull}>
                <div className={styles.head}>
                    <div>
                        <h2 id="agents-market-title" className={styles.title}>
                            Biznesingiz uchun tayyor AI agentlar
                        </h2>
                    </div>
                    <a href={AGENT_APP_URL} className={styles.allLink}>
                        Agentni ochish
                        <RiArrowRightUpLine aria-hidden="true" />
                    </a>
                </div>

                <ul className={styles.grid}>
                    {AI_AGENTS.map((agent) => (
                        <li key={agent.id} className={styles.item}>
                            <a
                                href={agentPath(agent.id)}
                                className={styles.card}
                                aria-label={`${agent.name} — ${agent.role}`}>
                                <div className={styles.photo}>
                                    <img
                                        src={agentImage(agent.id)}
                                        alt={agent.name}
                                        width={320}
                                        height={320}
                                        loading="lazy"
                                        decoding="async"
                                    />
                                    <span className={styles.status}>
                                        <span className={styles.dot} />
                                        Ishga tayyor
                                    </span>
                                </div>
                                <div className={styles.body}>
                                    <span className={styles.name}>{agent.name}</span>
                                    <span className={styles.role}>{agent.role}</span>
                                    <span className={styles.skills}>
                                        {agent.skills.slice(0, 2).map((skill) => (
                                            <span key={skill} className={styles.skill}>
                                                {skill}
                                            </span>
                                        ))}
                                    </span>
                                    <span className={styles.cta}>
                                        Batafsil
                                        <RiArrowRightUpLine aria-hidden="true" />
                                    </span>
                                </div>
                            </a>
                        </li>
                    ))}
                </ul>

                <ul className={styles.moreGrid}>
                    {MORE_AGENTS.map(({ id, href, icon: Icon, name, role, skills, tone }) => (
                        <li key={id} className={styles.moreItem}>
                            <a href={href} className={styles.moreCard} aria-label={`${name} — ${role}`}>
                                <span className={`${styles.moreIcon} ${styles[tone]}`} aria-hidden="true">
                                    <Icon />
                                </span>
                                <span className={styles.moreBody}>
                                    <span className={styles.moreHead}>
                                        <span className={styles.name}>{name}</span>
                                        <span className={styles.moreStatus}>
                                            <span className={styles.dot} />
                                            Ishga tayyor
                                        </span>
                                    </span>
                                    <span className={styles.role}>{role}</span>
                                    <span className={styles.skills}>
                                        {skills.map((skill) => (
                                            <span key={skill} className={styles.skill}>
                                                {skill}
                                            </span>
                                        ))}
                                    </span>
                                </span>
                                <span className={styles.moreCta}>
                                    Batafsil
                                    <RiArrowRightUpLine aria-hidden="true" />
                                </span>
                            </a>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
};

export default AgentsMarket;
