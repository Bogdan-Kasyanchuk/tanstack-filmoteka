import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, stripSearchParams } from '@tanstack/react-router';
import * as z from 'zod/mini';

import MediaListPage from '@/components/lists/MediaListPage';
import { MEDIA_LISTS } from '@/components/lists/mediaLists';
import { notFoundOnInvalidSearch } from '@/lib/listSearch';
import { listTitle } from '@/lib/listTitle';
import { seo } from '@/lib/seo';
import { getLocale } from '@/paraglide/runtime';
import { page } from '@/tmdb/input';
import { TV_LIST_TYPES, type TvListType, mediaListQueryOptions } from '@/tmdb/lists';

// Сторінка TV Shows (page-lists): той самий «дріт», що й у Movies (D2–D5),
// вигляд і тексти — спільні (`MediaListPage`, `MEDIA_LISTS.tv`).

const tvShowsSearch = z.object({
    type: z._default(z.enum(TV_LIST_TYPES), 'airing_today'),
    page: z._default(page, 1)
});

const tvShows = (deps: { type: TvListType, page: number }) =>
    mediaListQueryOptions({ media: 'tv', ...deps, locale: getLocale() });

export const Route = createFileRoute('/tv-shows/')({
    validateSearch: tvShowsSearch,
    search: { middlewares: [ stripSearchParams({ type: 'airing_today', page: 1 }) ] },
    onError: notFoundOnInvalidSearch,
    loaderDeps: ({ search }) => ({ type: search.type, page: search.page }),
    loader: ({ context, deps }) => context.queryClient.ensureQueryData(tvShows(deps)),
    head: ({ match }) => {
        const tv = MEDIA_LISTS.tv;
        const list = tv.lists[ match.search.type ];

        return {
            meta: seo({
                title: listTitle(tv.title(), [ list.label() ], match.search.page),
                description: list.description()
            })
        };
    },
    component: RouteComponent
});

function RouteComponent() {
    const deps = Route.useLoaderDeps();
    const { data } = useSuspenseQuery(tvShows(deps));

    return (
        <MediaListPage
            media="tv"
            data={ data }
            { ...deps }
        />
    );
}
