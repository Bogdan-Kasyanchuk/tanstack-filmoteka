import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, stripSearchParams } from '@tanstack/react-router';
import * as z from 'zod/mini';

import { TRENDING_LISTS } from '@/components/lists/trendingLists';
import TrendingPage from '@/components/lists/TrendingPage';
import { notFoundOnInvalidSearch } from '@/lib/listSearch';
import { listTitle } from '@/lib/listTitle';
import { seo } from '@/lib/seo';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import { page } from '@/tmdb/input';
import { TRENDING_TIMES, TRENDING_TYPES, type TrendingTime, type TrendingType, trendingQueryOptions } from '@/tmdb/lists';

// Сторінка Trending (page-lists, D1): один роут, період — search param
// `time` поруч із `type`, а не `/trending/$time`. Патерн роуту — як у
// Movies (D2–D5). Головна (зміна 6) кличе `trendingQueryOptions` з тим
// самим входом (`day`, `all`, 1) — запис кешу один.

const trendingSearch = z.object({
    time: z._default(z.enum(TRENDING_TIMES), TRENDING_LISTS.defaultTime),
    type: z._default(z.enum(TRENDING_TYPES), TRENDING_LISTS.defaultType),
    page: z._default(page, 1)
});

const trending = (deps: { time: TrendingTime, type: TrendingType, page: number }) =>
    trendingQueryOptions({ ...deps, locale: getLocale() });

export const Route = createFileRoute('/trending')({
    validateSearch: trendingSearch,
    search: {
        middlewares: [
            stripSearchParams({ time: TRENDING_LISTS.defaultTime, type: TRENDING_LISTS.defaultType, page: 1 })
        ]
    },
    onError: notFoundOnInvalidSearch,
    loaderDeps: ({ search }) => ({ time: search.time, type: search.type, page: search.page }),
    loader: ({ context, deps }) => context.queryClient.ensureQueryData(trending(deps)),
    head: ({ match }) => {
        const search = match.search;
        // Обидва фільтри — завжди: «Trending: Today, All».
        const filters = [ TRENDING_LISTS.timeLabels[ search.time ](), TRENDING_LISTS.typeLabels[ search.type ]() ];

        return {
            meta: seo({
                title: listTitle(m.page_trending_title(), filters, search.page),
                description: TRENDING_LISTS.descriptions[ search.time ]()
            })
        };
    },
    component: RouteComponent
});

function RouteComponent() {
    const deps = Route.useLoaderDeps();
    const { data } = useSuspenseQuery(trending(deps));

    return (
        <TrendingPage
            data={ data }
            { ...deps }
        />
    );
}
