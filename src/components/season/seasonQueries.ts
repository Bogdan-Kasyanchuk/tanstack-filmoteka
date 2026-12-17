import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { Season } from '@/tmdb/schemas/tv';
import { episodeQueryOptions, seasonQueryOptions } from '@/tmdb/tv';

// Опції запитів сторінки сезону (page-season-episode-modal, D1).
//
// Фабрика, а не константа модуля (i18n-routing, D2): мова — з `getLocale()`
// у момент виклику. Епізод — лише коли він в адресі (`?episode=<n>`); без
// нього `null`, і `loader` не робить другого запиту.
export function seasonQueries(id: number, season: number, episode?: number) {
    const locale = getLocale();

    return {
        season: seasonQueryOptions({ id, season, locale }),
        episode: episode === undefined ? null : episodeQueryOptions({ id, season, episode, locale })
    };
}

// Бейдж hero: «Season 1» або, для сезону 0, «Specials».
export function seasonLabel(seasonNumber: number) {
    return seasonNumber === 0 ? m.label_specials() : m.label_season({ season: seasonNumber });
}

// Назва сезону для крихт, h1, `<title>` і рядка модалки: як у TMDB, а без
// назви — та сама, що на бейджі.
export function seasonTitle(season: Pick<Season, 'name' | 'seasonNumber'>) {
    return season.name || seasonLabel(season.seasonNumber);
}

// Номер епізоду на бейджі: «E01» / «Е01» — дві цифри, як у журналі.
export function episodeCode(number: number) {
    return m.label_episode_code({ number: String(number).padStart(2, '0') });
}
