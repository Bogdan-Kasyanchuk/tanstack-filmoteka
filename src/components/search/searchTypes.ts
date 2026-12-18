import { m } from '@/paraglide/messages';
import type { SearchType } from '@/tmdb/search';

// Підписи фільтра типу — ті самі на сторінці, у попапі й у назві документа.
// Функції, а не рядки: мова — в момент виклику.
export const SEARCH_TYPE_LABELS = {
    multi: m.filter_all,
    movie: m.nav_movies,
    tv: m.nav_tv_shows,
    person: m.nav_people
} as const satisfies Record<SearchType, () => string>;

// Сторінка запису — для рядків і підказок попапа.
export const CARD_ROUTES = {
    movie: '/movies/$id',
    tv: '/tv-shows/$id',
    person: '/people/$id'
} as const;

// Стан сторінки пошуку, як його описує адреса (`validateSearch`).
export type SearchState = {
    query: string,
    type: SearchType,
    adult: boolean,
    page: number
};
