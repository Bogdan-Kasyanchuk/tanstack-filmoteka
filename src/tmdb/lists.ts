import { queryOptions } from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import * as z from 'zod/mini';

import { FRESHNESS } from './freshness';
import { locale, page } from './input';
import { loadHomeHero, loadMediaList, loadPeopleList, loadTrending } from './lists.server';

// Переліки — спільні для входу server fn і схем search роутів сторінок
// списків (page-lists, D2): одне джерело, тож вони не розійдуться.
export const MOVIE_LIST_TYPES = [ 'now_playing', 'popular', 'top_rated', 'upcoming' ] as const;
export const TV_LIST_TYPES = [ 'airing_today', 'on_the_air', 'popular', 'top_rated' ] as const;
export const TRENDING_TYPES = [ 'all', 'movie', 'tv', 'person' ] as const;
export const TRENDING_TIMES = [ 'day', 'week' ] as const;

export type MovieListType = typeof MOVIE_LIST_TYPES[ number ];
export type TvListType = typeof TV_LIST_TYPES[ number ];
export type TrendingType = typeof TRENDING_TYPES[ number ];
export type TrendingTime = typeof TRENDING_TIMES[ number ];

export const mediaListInput = z.discriminatedUnion('media', [
    z.object({
        media: z.literal('movie'),
        type: z.enum(MOVIE_LIST_TYPES),
        page,
        locale
    }),
    z.object({
        media: z.literal('tv'),
        type: z.enum(TV_LIST_TYPES),
        page,
        locale
    })
]);

export type MediaListInput = z.infer<typeof mediaListInput>;

export const getMediaList = createServerFn()
    .validator(mediaListInput)
    .handler(({ data }) => loadMediaList(data));

export const mediaListQueryOptions = (input: MediaListInput) => queryOptions({
    queryKey: [ 'tmdb', 'media-list', input ],
    // signal: Query скасовує запит браузер → сервер, коли він більше не потрібен.
    queryFn: ({ signal }) => getMediaList({ data: input, signal }),
    staleTime: FRESHNESS.list.staleTime
});

export const trendingInput = z.object({
    type: z.enum(TRENDING_TYPES),
    time: z.enum(TRENDING_TIMES),
    page,
    locale
});

export type TrendingInput = z.infer<typeof trendingInput>;

export const getTrending = createServerFn()
    .validator(trendingInput)
    .handler(({ data }) => loadTrending(data));

// Головна й /trending (day, all, p1) кличуть це з однаковим входом і ділять запис кешу (O6).
export const trendingQueryOptions = (input: TrendingInput) => queryOptions({
    queryKey: [ 'tmdb', 'trending', input ],
    queryFn: ({ signal }) => getTrending({ data: input, signal }),
    staleTime: FRESHNESS.list.staleTime
});

export const peopleListInput = z.object({
    page,
    locale
});

export type PeopleListInput = z.infer<typeof peopleListInput>;

export const getPeopleList = createServerFn()
    .validator(peopleListInput)
    .handler(({ data }) => loadPeopleList(data));

export const peopleListQueryOptions = (input: PeopleListInput) => queryOptions({
    queryKey: [ 'tmdb', 'people-list', input ],
    queryFn: ({ signal }) => getPeopleList({ data: input, signal }),
    staleTime: FRESHNESS.list.staleTime
});

export const homeHeroInput = z.object({
    locale
});

export type HomeHeroInput = z.infer<typeof homeHeroInput>;

export const getHomeHero = createServerFn()
    .validator(homeHeroInput)
    .handler(({ data }) => loadHomeHero(data));

export const homeHeroQueryOptions = (input: HomeHeroInput) => queryOptions({
    queryKey: [ 'tmdb', 'home-hero', input ],
    queryFn: ({ signal }) => getHomeHero({ data: input, signal }),
    staleTime: FRESHNESS.list.staleTime
});
