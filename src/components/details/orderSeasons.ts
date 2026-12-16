import type { TvDetails } from '@/tmdb/schemas/media';

export type Season = TvDetails[ 'seasons' ][ number ];

// Сезони серіалу (page-movie-tv-details, D11): нумеровані за зростанням,
// «Specials» (номер 0) — останнім. TMDB віддає Specials першим, а дошка
// показує лише нумеровані (Відхилення 8).
export function orderSeasons(seasons: readonly Season[]): Season[] {
    const rank = (season: Season) => (season.seasonNumber === 0 ? Number.POSITIVE_INFINITY : season.seasonNumber);

    return [ ...seasons ].sort((a, b) => rank(a) - rank(b));
}
