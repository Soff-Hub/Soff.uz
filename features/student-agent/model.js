import dayjs from 'dayjs';

// The student agent: what the API's codes mean and how they read (student_agent_frontend.md, part 1).
// Soff.uz is in Uzbek; the backend's `text` is Uzbek too and wins where it comes.

export const STUDENT_PAGE_PATH = '/agents/student';
export const TOKENS_QUERY_KEY = ['student-agent-tokens'];
export const PLANS_QUERY_KEY = ['student-agent-plans'];
export const OPERATIONS_QUERY_KEY = ['student-agent-operations'];
export const GENERATIONS_QUERY_KEY = ['student-agent-generations'];
export const PAYMENT_QUERY_PARAM = 'student_purchase';
export const PAYMENT_STORAGE_KEY = 'student-agent-purchase';

const lastChatKey = (userId) => `student-agent-chat:${userId ?? 'anon'}`;
export const readLastChat = (userId) => {
    try {
        const id = Number(localStorage.getItem(lastChatKey(userId)));
        return Number.isFinite(id) && id > 0 ? id : null;
    } catch {
        return null;
    }
};
export const saveLastChat = (userId, id) => {
    try {
        localStorage.setItem(lastChatKey(userId), String(id));
    } catch {
        // Private mode: the next visit finds the chat through generations/ or starts a new one
    }
};

/** Dates come in Tashkent time without a zone */
export const parseDate = (value) => {
    if (!value) return null;
    const hasZone = /([zZ]|[+-]\d\d:?\d\d)$/.test(value);
    const d = dayjs(hasZone ? value : `${value}+05:00`);
    return d.isValid() ? d : null;
};
export const formatDate = (value) => parseDate(value)?.format('DD.MM.YYYY, HH:mm') || '';

// ---------- the ten kinds of work ----------
export const SERVICES = {
    report: { title: 'Referat', unit: 'pages' },
    mustaqil_ish: { title: 'Mustaqil ish', unit: 'pages' },
    kurs_ishi: { title: 'Kurs ishi', unit: 'pages' },
    diplom_ishi: { title: 'Diplom ishi', unit: 'pages' },
    bitiruv_diplom: { title: 'Bitiruv malakaviy ishi', unit: 'pages' },
    practice_report: { title: 'Amaliyot hisoboti', unit: 'pages' },
    laboratory_work: { title: 'Laboratoriya ishi', unit: 'pages' },
    ilmiy_maqola: { title: 'Ilmiy maqola', unit: null },
    tezis: { title: 'Tezis', unit: null },
    presentation: { title: 'Taqdimot', unit: 'slides' },
};
export const serviceTitle = (service) => SERVICES[service]?.title || service || 'Ish';

// The order of the card's rows; anything else follows under its own name
const FIELD_ORDER = [
    'lang',
    'page_size',
    'page_count',
    'title_hint',
    'subject',
    'fan_nomi',
    'lab_raqami',
    'field',
    'practice_type',
    'specialty',
    'organization_name',
    'organization_address',
    'duration_start',
    'duration_end',
    'education_form',
    'author',
    'talaba_fio',
    'student_full_name',
    'author_data',
    'group_name',
    'guruh',
    'group_number',
    'checker',
    'rahbar_fio',
    'supervisor_name',
    'faculty_name',
    'fakultet',
    'faculty',
    'kafedra',
    'department',
    'universitet',
    'university_name',
    'vazirlik',
    'shahar',
    'yil',
    'tasks_done',
    'skills_gained',
    'problems_faced',
];
const TITLE_KEYS = ['title', 'mavzu', 'topic', 'specialty'];

const LABELS = {
    title: 'Mavzu',
    mavzu: 'Mavzu',
    topic: 'Mavzu',
    title_hint: "Qo'shimcha istaklar",
    lang: 'Hujjat tili',
    page_size: 'Betlar soni',
    page_count: 'Betlar soni',
    author: 'Talaba F.I.Sh.',
    talaba_fio: 'Talaba F.I.Sh.',
    student_full_name: 'Talaba F.I.Sh.',
    full_name: 'Talaba F.I.Sh.',
    checker: "O'qituvchi (rahbar)",
    rahbar_fio: "O'qituvchi (rahbar)",
    supervisor_name: "O'qituvchi (rahbar)",
    checker_name: "O'qituvchi (rahbar)",
    universitet: 'Universitet',
    university_name: 'Universitet',
    university: 'Universitet',
    faculty_name: 'Fakultet',
    fakultet: 'Fakultet',
    faculty: 'Fakultet',
    kafedra: 'Kafedra',
    department: 'Kafedra',
    group_name: 'Guruh',
    guruh: 'Guruh',
    group_number: 'Guruh',
    group: 'Guruh',
    subject: 'Fan',
    fan_nomi: 'Fan',
    vazirlik: 'Vazirlik',
    shahar: 'Shahar',
    yil: 'Yil',
    lab_raqami: 'Laboratoriya ishi raqami',
    field: 'Fan sohasi',
    position: 'Lavozim',
    orcid: 'ORCID',
    practice_type: 'Amaliyot turi',
    specialty: 'Mutaxassislik',
    organization_name: 'Tashkilot',
    organization_address: 'Tashkilot manzili',
    education_form: "Ta'lim shakli",
    duration_start: 'Amaliyot boshlanishi',
    duration_end: 'Amaliyot tugashi',
    tasks_done: 'Bajarilgan ishlar',
    skills_gained: "Olingan ko'nikmalar",
    problems_faced: 'Duch kelingan muammolar',
};

const fieldLabel = (key, service) => {
    if ((key === 'page_size' || key === 'page_count') && service === 'presentation') return 'Slaydlar soni';
    if (service === 'ilmiy_maqola' && ['author', 'talaba_fio', 'student_full_name', 'full_name'].includes(key)) return 'Muallif';
    return LABELS[key] || key;
};

const LANGS = { uz: "O'zbekcha", uzn: "O'zbekcha (yangi alifbo)", ru: 'Ruscha', en: 'Inglizcha', kaa: 'Qoraqalpoqcha' };
let langNames = null;
export const langLabel = (code) => {
    if (!code) return '';
    if (LANGS[code]) return LANGS[code];
    try {
        langNames = langNames || new Intl.DisplayNames(['uz', 'ru', 'en'], { type: 'language' });
        const name = langNames.of(code);
        return name && name !== code ? name.charAt(0).toUpperCase() + name.slice(1) : code;
    } catch {
        return code;
    }
};

const isEmpty = (value) =>
    value == null || value === '' || (Array.isArray(value) && value.length === 0) || (typeof value === 'object' && !Array.isArray(value) && Object.values(value).every((v) => v == null || v === ''));

/** The card's heading: the first of title, mavzu, topic, specialty */
export const workTitle = (generation) => {
    const args = generation?.arguments || {};
    const key = TITLE_KEYS.find((k) => typeof args[k] === 'string' && args[k].trim());
    return key ? args[key].trim() : serviceTitle(generation?.service);
};

/**
 * The card's rows: [{key, label, value}] where value is a string or a list of strings. `author_data` opens
 * into its own rows, nulls and empties are dropped, unknown fields keep their name.
 */
export const workRows = (generation) => {
    const args = generation?.arguments || {};
    const service = generation?.service;
    const titleKey = TITLE_KEYS.find((k) => typeof args[k] === 'string' && args[k].trim());
    const keys = Object.keys(args).filter((k) => k !== titleKey);
    keys.sort((a, b) => {
        const ia = FIELD_ORDER.indexOf(a);
        const ib = FIELD_ORDER.indexOf(b);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
    const rows = [];
    keys.forEach((key) => {
        const value = args[key];
        if (isEmpty(value)) return;
        if (key === 'author_data' && typeof value === 'object' && !Array.isArray(value)) {
            Object.entries(value).forEach(([k, v]) => {
                if (isEmpty(v)) return;
                rows.push({ key: `author_data.${k}`, label: fieldLabel(k, service), value: String(v) });
            });
            return;
        }
        if (key === 'lang') return rows.push({ key, label: fieldLabel(key, service), value: langLabel(String(value)) });
        if (Array.isArray(value)) return rows.push({ key, label: fieldLabel(key, service), value: value.map(String) });
        if (typeof value === 'object') {
            return rows.push({
                key,
                label: fieldLabel(key, service),
                value: Object.entries(value)
                    .filter(([, v]) => !isEmpty(v))
                    .map(([k, v]) => `${fieldLabel(k, service)}: ${v}`),
            });
        }
        rows.push({ key, label: fieldLabel(key, service), value: String(value) });
    });
    return rows;
};

// ---------- statuses ----------
export const ACTIVE_STATUSES = ['starting', 'queued', 'running'];
export const isActiveWork = (g) => Boolean(g && ACTIVE_STATUSES.includes(g.status));

const FAILED_TEXT = {
    generation_failed: "Ishni tayyorlab bo'lmadi. Tokenlar qaytarildi.",
    timeout: "Ish belgilangan vaqtda tayyor bo'lmadi. Tokenlar qaytarildi.",
    closed: 'Ish administrator tomonidan yopildi. Tokenlar qaytarildi.',
};
export const failedText = (error) => FAILED_TEXT[error] || 'Ish bajarilmadi. Tokenlar qaytarildi.';

/** What a work's state reads as: {tone, label, note} */
export const workState = (g) => {
    if (!g) return null;
    switch (g.status) {
        case 'pending':
            return g.error === 'too_many_active'
                ? { tone: 'warn', label: 'Tasdiqlash kutilmoqda', note: "Buyurtma qabul qilinmadi: avval jarayondagi ishlardan biri tayyor bo'lsin. Tokenlar qaytarildi." }
                : { tone: 'idle', label: 'Tasdiqlash kutilmoqda' };
        case 'replaced':
            return { tone: 'muted', label: 'Yangi kartochka bilan almashtirildi' };
        case 'starting':
        case 'queued':
        case 'running':
            return g.error === 'delayed'
                ? { tone: 'warn', label: 'Tayyorlanmoqda', note: "Odatdagidan ko'proq vaqt olyapti. Tayyor bo'lishi bilan shu yerda paydo bo'ladi." }
                : { tone: 'live', label: 'Tayyorlanmoqda', note: 'Odatda bir necha daqiqa. Sahifadan chiqib ketsangiz ham ish davom etadi.' };
        case 'ready':
            return { tone: 'done', label: 'Tayyor' };
        case 'failed':
            return { tone: 'error', label: "Bo'lmadi", note: failedText(g.error) };
        default:
            return { tone: 'idle', label: g.status };
    }
};

/** An `event` message's line: its `text` is the work's new status */
export const eventLine = (status, generation) => {
    if (status === 'ready') return `Ish tayyor: ${workTitle(generation)}`;
    if (status === 'failed') return "Ish bo'lmadi, tokenlar qaytarildi";
    if (status === 'pending') return 'Buyurtma qabul qilinmadi, tokenlar qaytarildi';
    return null;
};

// ---------- errors ----------
const ERROR_TEXT = {
    network: "Aloqa uzildi. Internetni tekshirib, qayta urinib ko'ring.",
    model_unavailable: "Yordamchi hozir javob bera olmayapti. Birozdan keyin qayta urinib ko'ring.",
    soffia_unavailable: "Ishlar xizmati hozir javob bermayapti. Birozdan keyin qayta urinib ko'ring.",
    answer_limit: "Javob juda uzun bo'lib ketdi. Savolni qisqaroq yozib ko'ring.",
    internal: "Xatolik yuz berdi. Qayta urinib ko'ring.",
    interrupted: "Javob uzilib qoldi. Qayta urinib ko'ring.",
    bad_text: "Xabar 1 dan 4000 tagacha belgidan iborat bo'lishi kerak.",
    payment_failed: "To'lov amalga oshmadi",
    not_allowed: "Yordamchi sinovda, hozircha hammaga ochiq emas.",
    disabled: "Yordamchi hozircha o'chirilgan.",
    not_found: 'Topilmadi.',
    busy: 'Avvalgi xabarga javob hali tayyor emas.',
    price_changed: "Narx o'zgardi. Yangi narxni ko'rib, qayta tasdiqlang.",
    card_replaced: 'Bu kartochka eskirgan. Chatdagi oxirgi kartochkani tasdiqlang.',
    no_price: "Bu ishga hozircha buyurtma berib bo'lmaydi.",
    daily_limit: 'Bugungi xabarlar limiti tugadi. Ertaga davom eting.',
};
const GENERIC = "Xatolik yuz berdi. Qayta urinib ko'ring.";

/** Our text for a code, else the backend's `text`, else a general one */
export const errorText = (codeOrError) => {
    if (!codeOrError) return GENERIC;
    if (typeof codeOrError === 'string') return ERROR_TEXT[codeOrError] || GENERIC;
    const { code, text, data } = codeOrError;
    if (code === 'not_enough_tokens' && data?.missing != null) return `Tokenlar yetarli emas: yana ${data.missing} ta kerak.`;
    if (code === 'soffia_unavailable' && !text) return "Fayl hozir ochilmayapti. Birozdan keyin urinib ko'ring.";
    if (text) return text;
    return ERROR_TEXT[code] || GENERIC;
};

// ---------- tokens ----------
export const OPERATION_LABELS = {
    purchase: 'Token sotib olindi',
    debit: 'Ish buyurtma qilindi',
    refund: 'Tokenlar qaytarildi',
    payment_return: "To'lov qaytarildi",
    admin: "Administrator o'zgartirdi",
};

export const tokensWord = (n) => `${n} token`;
