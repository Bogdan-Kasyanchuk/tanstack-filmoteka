// Мови застосунку. До Paraglide (зміна 3) — єдине джерело набору мов;
// потім тест звірить, що набір той самий, що в Paraglide (design.md, D6).
export const LOCALES = [ 'en', 'uk' ] as const;

export type Locale = typeof LOCALES[ number ];

const TMDB_LANGUAGES = {
    en: 'en-US',
    uk: 'uk-UA'
} as const satisfies Record<Locale, string>;

// TMDB чекає тег мови з регіоном: від нього залежать і тексти, і дати релізів.
export function tmdbLanguage(locale: Locale) {
    return TMDB_LANGUAGES[ locale ];
}
