import React from 'react';
import PageLayout from '~/widgets/layouts/PageLayout';
import Meta from '~/shared/ui/meta';
import SupportAgent from '~/widgets/support-agent';

// The Support agent: Instagram auto-replies. Its own page, not one of AI_AGENTS: until Meta approves
// the app it stays out of the catalogue and out of search, and only its direct link opens it.
export default function SupportAgentPage() {
    return (
        <PageLayout>
            <Meta
                title="Support — Instagram avtojavoblari | SoffX · Soff.uz"
                description="Instagram’da kommentlarga va direktga o‘zi javob beradi, telefon raqamini so‘raydi va lidlarni yig‘adi."
                robots="noindex, nofollow"
            />
            <SupportAgent />
        </PageLayout>
    );
}
