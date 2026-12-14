import { m } from '@/paraglide/messages';
import { TRENDING_TIMES, TRENDING_TYPES, type TrendingTime, type TrendingType } from '@/tmdb/lists';

import type { Text } from './mediaLists';

// Конфіг сторінки Trending (page-lists, D8): дві групи фільтрів — період і
// тип. Роут бере звідси значення за замовчуванням, `head()` — підписи для
// заголовка документа й опис. Тексти — функції `m.*` (як у `MEDIA_LISTS`).
export const TRENDING_LISTS = {
    times: TRENDING_TIMES,
    defaultTime: 'day',
    types: TRENDING_TYPES,
    defaultType: 'all',
    timeLabels: {
        day: m.filter_today,
        week: m.filter_this_week
    },
    typeLabels: {
        all: m.filter_all,
        movie: m.nav_movies,
        tv: m.nav_tv_shows,
        person: m.nav_people
    },
    // підзаголовок сторінки й опис документа
    descriptions: {
        day: m.page_trending_today_description,
        week: m.page_trending_this_week_description
    }
} as const satisfies {
    times: readonly TrendingTime[],
    defaultTime: TrendingTime,
    types: readonly TrendingType[],
    defaultType: TrendingType,
    timeLabels: Record<TrendingTime, Text>,
    typeLabels: Record<TrendingType, Text>,
    descriptions: Record<TrendingTime, Text>
};
