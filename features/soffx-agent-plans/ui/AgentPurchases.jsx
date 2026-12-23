import React, { useState } from 'react';
import Link from 'next/link';
import dayjs from 'dayjs';
import { Button, Empty, Pagination, Skeleton } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { RiArrowRightUpLine, RiGift2Line, RiRefreshLine } from 'react-icons/ri';
import { STUDIO_BG, agentImage, agentPath } from '~/entities/ai-agent/model';
import { addPeriodToThousands } from '~/features/account/ui/price-formatter';
import { fetchAgentPurchases } from '../api';
import { AGENT_PAGE_BY_KEY, AGENT_PURCHASES_QUERY_KEY, AGENTS_WITHOUT_IMAGE, agentAppUrl } from '../model';
import styles from './AgentPurchases.module.scss';

const PAGE_SIZE = 10;

const PROVIDERS = { card: 'Karta', click: 'Click', payme: 'Payme' };

const formatDate = (value) => (value ? dayjs(value).format('DD.MM.YYYY') : '');

// Where the agent's term stands: no end, still open, or over
const termOf = (endsAt) => {
    if (!endsAt) return { kind: 'forever', text: 'Muddatsiz' };
    const end = dayjs(endsAt);
    if (!end.isValid()) return { kind: 'forever', text: 'Muddatsiz' };
    return end.isAfter(dayjs())
        ? { kind: 'active', text: `${formatDate(endsAt)} gacha faol` }
        : { kind: 'expired', text: `Muddati tugagan: ${formatDate(endsAt)}` };
};

// «Mini tarifi · 1 oy · 100 kredit/oy»; a purchase without a tariff shows only its months
const planLine = (p) =>
    [
        p.plan_name ? `${p.plan_name} tarifi` : null,
        p.months === 12 ? '12 oy' : `${p.months || 1} oy`,
        p.credits > 0 ? `${addPeriodToThousands(p.credits)} kredit/oy` : null,
    ]
        .filter(Boolean)
        .join(' · ');

const PurchaseRow = ({ purchase: p }) => {
    const page = AGENT_PAGE_BY_KEY[p.agent];
    const term = termOf(p.ends_at);
    const gift = Number(p.amount) === 0;
    const title = p.title || (p.agent === 'all' ? 'Butun jamoa' : p.agent);
    const open = term.kind !== 'expired';

    return (
        <li className={styles.row}>
            <span className={styles.avatar} style={{ background: STUDIO_BG }}>
                {page && !AGENTS_WITHOUT_IMAGE.has(p.agent) ? (
                    <img src={agentImage(page)} alt="" loading="lazy" />
                ) : (
                    <span>{title.slice(0, 1)}</span>
                )}
            </span>

            <div className={styles.main}>
                <div className={styles.titleLine}>
                    <h3 className={styles.title}>{title}</h3>
                    <span className={`${styles.term} ${styles[term.kind]}`}>{term.text}</span>
                </div>
                <p className={styles.plan}>{planLine(p)}</p>
                <p className={styles.meta}>
                    Xarid: {formatDate(p.created_at)}
                    {!gift && PROVIDERS[p.provider] ? ` · ${PROVIDERS[p.provider]}` : ''}
                </p>
            </div>

            <div className={styles.side}>
                {gift ? (
                    <span className={styles.gift}>
                        <RiGift2Line aria-hidden /> Sovg'a
                    </span>
                ) : (
                    <span className={styles.amount}>{addPeriodToThousands(p.amount)} so'm</span>
                )}
                {page &&
                    (open ? (
                        <a className={styles.action} href={agentAppUrl(p.agent)}>
                            Ochish <RiArrowRightUpLine aria-hidden />
                        </a>
                    ) : (
                        <Link href={agentPath(page)}>
                            <a className={`${styles.action} ${styles.renew}`}>Uzaytirish</a>
                        </Link>
                    ))}
            </div>
        </li>
    );
};

// Every Soffx agent the user has bought, expired ones too, newest first. A renewal is a second row;
// what is open now is `agents/my/`. After Click or Payme the new row may take a few seconds.
const AgentPurchases = () => {
    const [page, setPage] = useState(1);
    const { data, isLoading, isError, isFetching, refetch } = useQuery({
        queryKey: [...AGENT_PURCHASES_QUERY_KEY, page],
        queryFn: () => fetchAgentPurchases({ limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
        keepPreviousData: true,
        staleTime: 30 * 1000,
    });

    const header = (
        <div className={styles.header}>
            <p className={styles.sub}>Sotib olgan barcha Soffx agentlaringiz, muddati tugaganlari ham.</p>
            <Button icon={<RiRefreshLine />} onClick={() => refetch()} loading={isFetching && !isLoading}>
                Yangilash
            </Button>
        </div>
    );

    if (isLoading) {
        return (
            <div className={styles.card}>
                {header}
                <Skeleton active avatar paragraph={{ rows: 2 }} />
                <Skeleton active avatar paragraph={{ rows: 2 }} />
            </div>
        );
    }

    if (isError) {
        return (
            <div className={styles.card}>
                {header}
                <div className={styles.state}>
                    <p>Xaridlarni yuklab bo'lmadi.</p>
                    <Button onClick={() => refetch()}>Qayta urinish</Button>
                </div>
            </div>
        );
    }

    if (!data?.results?.length) {
        return (
            <div className={styles.card}>
                {header}
                <Empty description="Hali agent sotib olmagansiz">
                    <Link href="/#agents-market-title">
                        <a className={styles.cta}>Agentlarni ko'rish</a>
                    </Link>
                </Empty>
            </div>
        );
    }

    return (
        <div className={styles.card}>
            {header}
            <ul className={styles.list}>
                {data.results.map((p) => (
                    <PurchaseRow key={p.id} purchase={p} />
                ))}
            </ul>
            {data.count > PAGE_SIZE && (
                <Pagination
                    className={styles.pager}
                    current={page}
                    pageSize={PAGE_SIZE}
                    total={data.count}
                    onChange={setPage}
                    showSizeChanger={false}
                />
            )}
            <p className={styles.note}>Click yoki Payme orqali to'langan xarid bir necha soniyadan keyin chiqadi.</p>
        </div>
    );
};

export default AgentPurchases;
