import React from 'react';
import dayjs from 'dayjs';
import { MdCheckCircle } from 'react-icons/md';
import { addPeriodToThousands } from '~/features/account/ui/price-formatter';
import { AGENT_CHAT_URL } from '~/entities/ai-agent/model';
import styles from './AgentCheckoutModal.module.scss';

// After a paid purchase: the agent is open and the first month's credits are on the Soffx balance.
const AgentPaidView = ({ agent, purchase, planName, onClose }) => {
    const endsAt = purchase?.ends_at ? dayjs(purchase.ends_at) : null;
    const credits = purchase?.credits;

    return (
        <div className={styles.done}>
            <MdCheckCircle className={styles.doneIcon} />
            <h3 className={styles.doneTitle}>{agent.name} ochildi</h3>
            <p className={styles.doneText}>
                {planName ? `«${planName}» tarifi` : 'Tarif'}
                {purchase?.months === 12 ? ', 12 oy' : purchase?.months ? ', 1 oy' : ''}
                {endsAt?.isValid() ? `. Agent ${endsAt.format('DD.MM.YYYY')} gacha ochiq.` : '.'}
            </p>
            {credits > 0 && (
                <p className={styles.doneText}>
                    {addPeriodToThousands(credits)} kredit Soffx balansingizga tushdi
                    {purchase?.months === 12 ? ', keyingilari har 30 kunda tushadi' : ''}. Soffx'da hali biznes
                    bo'lmasa, kreditlar uni yaratganingizda tushadi.
                </p>
            )}
            <a href={`${AGENT_CHAT_URL}?agent=${agent.id}`} className={styles.submitBtn}>
                Agent bilan ishlash
            </a>
            <button type="button" className={styles.linkBtn} onClick={onClose}>
                Yopish
            </button>
        </div>
    );
};

export default AgentPaidView;
