import type { Locale } from '@/lib/locale';

// Назви країн і мов мовою сторінки (design.md, D6; баги 5.3, 6.2).
// TMDB дає ISO-коди й англійські назви — в uk це «United States» посеред
// українського тексту. Intl.DisplayNames знає назви з ICU (у Node — full-icu).

type Kind = 'region' | 'language';

const cache = new Map<string, Intl.DisplayNames>();

function displayNames(locale: Locale, kind: Kind) {
    const id = `${ locale }:${ kind }`;
    let names = cache.get(id);

    if (!names) {
        names = new Intl.DisplayNames(locale, { type: kind, fallback: 'code' });
        cache.set(id, names);
    }

    return names;
}

// Код, якого ICU не знає (TMDB має власні, як мова `cn` чи `xx` — «без мови»),
// Intl повертає як є. Тоді беремо назву від TMDB, а без неї — сам код.
function nameOf(kind: Kind, code: string, locale: Locale, tmdbName?: string | null) {
    let name: string | undefined;

    try {
        name = displayNames(locale, kind).of(code);
    } catch {
        // RangeError на синтаксично неможливий код — той самий випадок, що невідомий.
    }

    if (name && name.toLowerCase() !== code.toLowerCase()) {
        return name;
    }

    return tmdbName && tmdbName.trim() !== '' ? tmdbName : code;
}

export function countryName(code: string, locale: Locale, tmdbName?: string | null) {
    return nameOf('region', code, locale, tmdbName);
}

export function languageName(code: string, locale: Locale, tmdbName?: string | null) {
    return nameOf('language', code, locale, tmdbName);
}
