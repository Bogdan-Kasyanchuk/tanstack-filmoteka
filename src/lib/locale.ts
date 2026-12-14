// Відносний імпорт, а не `@/paraglide/...`: модуль вантажить і голий node
// (scripts/record-tmdb-fixtures.ts), який аліасів Vite не знає.
import { type Locale, locales } from '../paraglide/runtime.js';

// Набір мов — з Paraglide (project.inlang/settings.json), єдине джерело.
// Тут він лише перевидається для схем входу (`src/tmdb/input.ts`) і скриптів.
export const LOCALES = locales;

export type { Locale };

const TMDB_LANGUAGES = {
    en: 'en-US',
    uk: 'uk-UA'
} as const satisfies Record<Locale, string>;

// TMDB чекає тег мови з регіоном: від нього залежать і тексти, і дати релізів.
export function tmdbLanguage(locale: Locale) {
    return TMDB_LANGUAGES[ locale ];
}

const OG_LOCALES = {
    en: 'en_US',
    uk: 'uk_UA'
} as const satisfies Record<Locale, string>;

// Open Graph чекає `мова_РЕГІОН` з підкресленням (https://ogp.me/#optional).
export function ogLocale(locale: Locale) {
    return OG_LOCALES[ locale ];
}
