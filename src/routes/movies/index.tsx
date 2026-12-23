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
import { MOVIE_LIST_TYPES, type MovieListType, mediaListQueryOptions } from '@/tmdb/lists';

const moviesSearch = z.object({
    type: z._default(z.enum(MOVIE_LIST_TYPES), 'now_playing'),
    page: z._default(page, 1)
});

const movies = (deps: { type: MovieListType, page: number }) =>
    mediaListQueryOptions({ media: 'movie', ...deps, locale: getLocale() });

export const Route = createFileRoute('/movies/')({
    validateSearch: moviesSearch,
    search: { middlewares: [ stripSearchParams({ type: 'now_playing', page: 1 }) ] },
    onError: notFoundOnInvalidSearch,
    loaderDeps: ({ search }) => ({ type: search.type, page: search.page }),
    loader: ({ context, deps }) => context.queryClient.ensureQueryData(movies(deps)),
    head: ({ match }) => {
        const movie = MEDIA_LISTS.movie;

        const list = movie.lists[ match.search.type ];

        return {
            meta: seo({
                title: listTitle(movie.title(), [ list.label() ], match.search.page),
                description: list.description()
            })
        };
    },
    component: RouteComponent
});

function RouteComponent() {
    const deps = Route.useLoaderDeps();

    const { data } = useSuspenseQuery(movies(deps));

    return (
        <MediaListPage
            media="movie"
            data={ data }
            { ...deps }
        />
    );
}
