import { formatDate, formatMoney } from '@/lib/format';
import type { Locale } from '@/lib/locale';
import { showTypeLabel } from '@/lib/tmdbLabels';
import { m } from '@/paraglide/messages';
import type { MediaDetails } from '@/tmdb/schemas/media';

// Рядки фактів біля Overview (spec «Overview and facts»): `dt` — підпис
// без двокрапки (`fact_*`, D14), `dd` — значення або посилання (WebSite).
// Невідоме значення рядка не дає (баг 5.4) — розмітці лишається лише
// намалювати список. `wide` — рядок на обидві колонки сітки: довгі значення.
// Ті самі рядки дає й людина (`personFacts`, page-person, D3).
export type Fact = { key: string, label: string, wide?: boolean } & ({ value: string } | { href: string });

// Мови й країни — повністю, через « • » (дошка).
const LIST_SEPARATOR = ' • ';

type Row = [ key: string, label: string, value: string | null ];

function list(values: readonly string[]) {
    return values.length > 0 ? values.join(LIST_SEPARATOR) : null;
}

export function detailsFacts(details: MediaDetails, locale: Locale): Fact[] {
    const options = { locale };
    const dates: Row[] = details.media === 'movie'
        ? [ [ 'release', m.fact_release({}, options), formatDate(details.date, locale) ] ]
        : [
            [ 'first-air-date', m.fact_first_air_date({}, options), formatDate(details.date, locale) ],
            [ 'last-air-date', m.fact_last_air_date({}, options), formatDate(details.lastAirDate, locale) ],
            [ 'type', m.fact_type({}, options), details.showType ? showTypeLabel(details.showType, locale) : null ]
        ];
    const money: Row[] = details.media === 'movie'
        ? [
            [ 'budget', m.fact_budget({}, options), formatMoney(details.budget, locale) ],
            [ 'revenue', m.fact_revenue({}, options), formatMoney(details.revenue, locale) ]
        ]
        : [];
    const rows: Row[] = [
        ...dates,
        [ 'original-language', m.fact_original_language({}, options), details.originalLanguage ],
        ...money,
        [ 'spoken-languages', m.fact_spoken_languages({}, options), list(details.spokenLanguages) ],
        [ 'countries', m.fact_countries({}, options), list(details.countries) ]
    ];
    const facts: Fact[] = rows.flatMap(([ key, label, value ]) => (value ? [ { key, label, value } ] : []));

    return details.homepage
        ? [ ...facts, { key: 'website', label: m.fact_website({}, options), href: details.homepage, wide: true } ]
        : facts;
}
