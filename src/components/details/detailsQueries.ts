import { getLocale } from '@/paraglide/runtime';
import { trendingQueryOptions } from '@/tmdb/lists';
import { mediaDetailsQueryOptions, reviewsInfiniteQueryOptions } from '@/tmdb/media';
import type { Media } from '@/tmdb/schemas/cards';

// Опції запитів сторінки деталей (page-movie-tv-details, D1).
//
// Фабрика, а не константа модуля (i18n-routing, D2): мова — з `getLocale()`
// у момент виклику. Роут (`loader`) і компоненти кличуть її з тим самим
// входом, тож ключі кешу збігаються.
//
// Тренди — рівно той вхід, який `/trending` будує для `?type=movie|tv`
// (`time: 'day'`, `page: 1`): «All trending … today» не робить запиту (D12, O6).
// Відгуки — без мови (D4): en- і uk-сторінки ділять один запис.
export function detailsQueries(media: Media, id: number) {
    const locale = getLocale();

    return {
        details: mediaDetailsQueryOptions({ media, id, locale }),
        trending: trendingQueryOptions({ type: media, time: 'day', page: 1, locale }),
        reviews: reviewsInfiniteQueryOptions({ media, id })
    };
}
