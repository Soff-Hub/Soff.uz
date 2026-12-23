import React from 'react';
import PageLayout from '~/widgets/layouts/PageLayout';
import Meta from '~/shared/ui/meta';
import { StudentAgent } from '~/features/student-agent';

// The student agent: a chat where a student orders coursework (referat, kurs ishi, taqdimot…) for tokens.
// Not in the catalogue: the section shows only to those GET student-agent/tokens/ answers 200 for
// (student_agent_frontend.md, 1.1), so it stays out of search.
export default function StudentAgentPage() {
    return (
        <PageLayout>
            <Meta
                title="Talaba yordamchisi — referat, kurs ishi, taqdimot | Soff.uz"
                description="Referat, mustaqil ish, kurs ishi, taqdimot va boshqa o‘quv ishlari: chatda yozing, tasdiqlang, fayl tayyor."
                robots="noindex, nofollow"
            />
            <StudentAgent />
        </PageLayout>
    );
}
