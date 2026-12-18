import { getLocale } from '@/paraglide/runtime';
import { trendingQueryOptions } from '@/tmdb/lists';
import { personQueryOptions } from '@/tmdb/person';

// Опції запитів сторінки людини (page-person, D1).
//
// Фабрика, а не константа модуля (i18n-routing, D2): мова — з `getLocale()`
// у момент виклику. Роут (`loader`) і компоненти кличуть її з тим самим id,
// тож ключі кешу збігаються.
//
// Тренди — рівно той вхід, який будують головна й `/trending?type=person`
// (`time: 'day'`, `page: 1`): «All trending people today» бере кеш (O6).
export function personQueries(id: number) {
    const locale = getLocale();

    return {
        person: personQueryOptions({ id, locale }),
        trending: trendingQueryOptions({ type: 'person', time: 'day', page: 1, locale })
    };
}
