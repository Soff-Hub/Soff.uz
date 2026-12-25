import React from 'react';
import { RiArrowRightUpLine, RiGraduationCapLine, RiInstagramLine } from 'react-icons/ri';
import styles from './style.module.scss';

import { AGENT_APP_URL, AI_AGENTS, agentImage, agentPath } from '~/entities/ai-agent/model';

// Agents outside the marketing team: same cards in the same grid. `image` is their portrait; without
// one the photo slot shows the agent's mark on its colour (`tone`) instead.
const MORE_AGENTS = [
    {
        id: 'student',
        href: '/agents/student',
        image: '/static/img/agents/student-bust.webp?v=1',
        icon: RiGraduationCapLine,
        name: 'Talaba yordamchisi',
        role: 'Referat, kurs ishi va taqdimot tayyorlaydi',
        skills: ['Referat', 'Taqdimot'],
        tone: 'student',
    },
    {
        id: 'support',
        href: '/agents/support',
        image: '/static/img/agents/support-bust.webp?v=1',
        icon: RiInstagramLine,
        name: 'Support',
        role: 'Instagram kommentlari va direktga javob beradi',
        skills: ['Avtojavob', 'Lidlar'],
        tone: 'instagram',
    },
];

const CARDS = [
    ...AI_AGENTS.map((agent) => ({
        id: agent.id,
        href: agentPath(agent.id),
        image: agentImage(agent.id),
        name: agent.name,
        role: agent.role,
        skills: agent.skills,
    })),
    ...MORE_AGENTS,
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
                    {CARDS.map(({ id, href, image, icon: Icon, name, role, skills, tone }) => (
                        <li key={id} className={styles.item}>
                            <a href={href} className={styles.card} aria-label={`${name} — ${role}`}>
                                <div className={`${styles.photo} ${image ? '' : styles[tone]}`}>
                                    {image ? (
                                        <img
                                            src={image}
                                            alt={name}
                                            width={320}
                                            height={320}
                                            loading="lazy"
                                            decoding="async"
                                        />
                                    ) : (
                                        <span className={styles.mark} aria-hidden="true">
                                            <Icon />
                                        </span>
                                    )}
                                    <span className={styles.status}>
                                        <span className={styles.dot} />
                                        Ishga tayyor
                                    </span>
                                </div>
                                <div className={styles.body}>
                                    <span className={styles.name}>{name}</span>
                                    <span className={styles.role}>{role}</span>
                                    <span className={styles.skills}>
                                        {skills.slice(0, 2).map((skill) => (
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
            </div>
        </section>
    );
};

export default AgentsMarket;
