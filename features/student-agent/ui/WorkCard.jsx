import React, { useState } from 'react';
import { BeatLoader } from 'react-spinners';
import { RiDownload2Line, RiFileTextLine, RiPresentationLine, RiTimeLine } from 'react-icons/ri';
import { downloadFile } from '../api';
import { errorText, serviceTitle, workRows, workState, workTitle } from '../model';
import styles from './StudentAgent.module.scss';

const FILE_LABEL = { docx: 'Word', pdf: 'PDF', pptx: 'PowerPoint' };

/**
 * A work: what the agent understood, its price and state. The student checks it and confirms with the button;
 * to change something they write in the chat and get a new card. `compact`: the list on «Ishlarim».
 */
const WorkCard = ({ generation, onConfirm, confirming = false, notice = null, compact = false }) => {
    const [downloading, setDownloading] = useState(null);
    const [downloadError, setDownloadError] = useState(null);
    const state = workState(generation);
    const rows = compact ? [] : workRows(generation);
    const canConfirm = generation.status === 'pending' && onConfirm;
    const Icon = generation.service === 'presentation' ? RiPresentationLine : RiFileTextLine;

    const download = async (file) => {
        if (downloading) return;
        setDownloading(file.file);
        setDownloadError(null);
        try {
            await downloadFile(file);
        } catch (err) {
            setDownloadError(err?.status === 404 ? 'Fayl topilmadi.' : errorText(err?.code === 'soffia_unavailable' ? { code: 'soffia_unavailable' } : err));
        } finally {
            setDownloading(null);
        }
    };

    return (
        <article
            className={`${styles.work} ${generation.status === 'replaced' ? styles.workFaded : ''} ${compact ? styles.workCompact : ''}`}
            aria-label={`${serviceTitle(generation.service)}: ${workTitle(generation)}`}>
            <header className={styles.workHead}>
                <span className={styles.workIcon} aria-hidden>
                    <Icon />
                </span>
                <div className={styles.workHeading}>
                    <span className={styles.workKind}>{serviceTitle(generation.service)}</span>
                    <h3 className={styles.workTitle}>{workTitle(generation)}</h3>
                </div>
                <span className={`${styles.badge} ${styles[`badge_${state.tone}`] || ''}`}>
                    {state.tone === 'live' && <span className={styles.pulse} aria-hidden />}
                    {state.label}
                </span>
            </header>

            {rows.length > 0 && (
                <dl className={styles.workRows}>
                    {rows.map((row) => (
                        <div key={row.key} className={styles.workRow}>
                            <dt>{row.label}</dt>
                            <dd>
                                {Array.isArray(row.value) ? (
                                    <ul>
                                        {row.value.map((v, i) => (
                                            <li key={i}>{v}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    row.value
                                )}
                            </dd>
                        </div>
                    ))}
                </dl>
            )}

            {state.note && (
                <p className={`${styles.workNote} ${styles[`note_${state.tone}`] || ''}`}>
                    {state.tone === 'live' && <RiTimeLine aria-hidden />}
                    {state.note}
                </p>
            )}
            {notice && (
                <p className={styles.workNotice} role="alert">
                    {notice}
                </p>
            )}

            <footer className={styles.workFoot}>
                <span className={styles.price}>
                    <b>{generation.token_cost}</b> token
                </span>
                {canConfirm && (
                    <button type="button" className={styles.confirm} disabled={confirming} onClick={() => onConfirm(generation)}>
                        {confirming ? <BeatLoader color="#fff" size={7} /> : 'Tasdiqlash'}
                    </button>
                )}
                {generation.status === 'ready' && generation.files?.length > 0 && (
                    <div className={styles.files}>
                        {generation.files.map((file) => (
                            <button
                                key={file.file}
                                type="button"
                                className={styles.download}
                                disabled={Boolean(downloading)}
                                onClick={() => download(file)}>
                                {downloading === file.file ? (
                                    <BeatLoader color="#00a44f" size={6} />
                                ) : (
                                    <>
                                        <RiDownload2Line aria-hidden /> {FILE_LABEL[file.file] || file.file.toUpperCase()}
                                    </>
                                )}
                            </button>
                        ))}
                    </div>
                )}
            </footer>
            {canConfirm && !compact && (
                <p className={styles.workHint}>O'zgartirish kerak bo'lsa, chatga yozing: yangi kartochka keladi.</p>
            )}
            {downloadError && (
                <p className={styles.workNotice} role="alert">
                    {downloadError}
                </p>
            )}
        </article>
    );
};

export default WorkCard;
