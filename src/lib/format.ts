import { m } from '@/paraglide/messages';

import type { Locale } from './locale';

// Форматування дат, чисел, тривалості й грошей мовою сторінки (i18n-routing, D6).
//
// Ізоморфний модуль: компоненти рендеряться і на сервері, і в браузері, тож
// результат не має залежати ні від поясу, ні від середовища — інакше
// hydration mismatch. Звідси фіксовані пояси нижче.
//
// `null` на вході — `null` на виході: невідоме значення сторінка не показує,
// а не друкує «0» чи «$0.00».

// Створення Intl-об'єкта дороге, а карток на сторінці 20+. Ключ — мова й опції.
const dateFormats = new Map<string, Intl.DateTimeFormat>();
const numberFormats = new Map<string, Intl.NumberFormat>();

function dateFormat(locale: Locale, options: Intl.DateTimeFormatOptions) {
    const id = `${ locale }:${ JSON.stringify(options) }`;
    let format = dateFormats.get(id);

    if (!format) {
        format = new Intl.DateTimeFormat(locale, options);
        dateFormats.set(id, format);
    }

    return format;
}

function numberFormat(locale: Locale, options: Intl.NumberFormatOptions = {}) {
    const id = `${ locale }:${ JSON.stringify(options) }`;
    let format = numberFormats.get(id);

    if (!format) {
        format = new Intl.NumberFormat(locale, options);
        numberFormats.set(id, format);
    }

    return format;
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

// Дата без часу (`YYYY-MM-DD`: реліз, день народження, ефір) — у UTC з обох
// боків. `new Date('2026-07-15')` — північ UTC, а в Лос-Анджелесі це ще 14 липня;
// `Date.UTC` + `timeZone: 'UTC'` дають той самий день будь-де.
export function formatDate(value: string | null, locale: Locale) {
    const parts = value ? DATE_ONLY.exec(value) : null;

    if (!parts) {
        return null;
    }

    const [ , year, month, day ] = parts.map(Number) as [ number, number, number, number ];

    return dateFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(Date.UTC(year, month - 1, day));
}

// Рік — не локалізований текст, лише перші чотири цифри дати.
export function formatYear(value: string | null) {
    return value && DATE_ONLY.test(value) ? value.slice(0, 4) : null;
}

// Дата з часом (публікація відео, відгуку) — у фіксованому поясі Києва, як
// `PARAMETERS.ZONE` старого проекту. Пояс браузера дав би біля півночі інший
// день, ніж сервер (UTC на Netlify).
export function formatDateTime(value: string | null, locale: Locale) {
    const time = value ? Date.parse(value) : NaN;

    if (Number.isNaN(time)) {
        return null;
    }

    return dateFormat(locale, { dateStyle: 'long', timeZone: 'Europe/Kyiv' }).format(time);
}

// Тривалість — повідомленнями, а не Intl.DurationFormat: для uk він дає
// «2г і 37х» (narrow) або «2 год і 37 хв» (short), а дизайн — «2h 37m».
export function formatRuntime(minutes: number | null, locale: Locale) {
    if (minutes === null) {
        return null;
    }

    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;

    return hours > 0 ?
        m.runtime_hours_minutes({ hours, minutes: rest }, { locale })
        : m.runtime_minutes({ minutes: rest }, { locale });
}

// Бюджет і збори TMDB — цілі долари, тож без копійок («$63,000,000», а не
// «$63,000,000.00» старого `currency-precise`). `narrowSymbol` — «$», а не «US$».
export function formatMoney(value: number | null, locale: Locale) {
    if (value === null) {
        return null;
    }

    return numberFormat(locale, {
        style: 'currency',
        currency: 'USD',
        currencyDisplay: 'narrowSymbol',
        maximumFractionDigits: 0
    }).format(value);
}

export function formatNumber(value: number | null, locale: Locale) {
    return value === null ? null : numberFormat(locale).format(value);
}

// Оцінка 0–10 з однією цифрою після коми: «8.4» / «8,4», і «8.0», а не «8».
export function formatScore(value: number | null, locale: Locale) {
    if (value === null) {
        return null;
    }

    return numberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value);
}
