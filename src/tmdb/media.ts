import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { createServerFn } from '@tanstack/react-start';
import * as z from 'zod/mini';

import { FRESHNESS } from './freshness';
import { id, locale, page } from './input';
import { loadMediaDetails, loadRecommendations, loadReviews, loadSimilar } from './media.server';
import type { MediaCard, Page } from './schemas/cards';
import type { Review } from './schemas/reviews';

// Movie і TV — один модуль з `media` (конвенція проекту: близнюків не плодимо).
const media = z.enum([ 'movie', 'tv' ]);

export const mediaDetailsInput = z.object({
    media,
    id,
    locale
});

export type MediaDetailsInput = z.infer<typeof mediaDetailsInput>;

export const getMediaDetails = createServerFn()
    .validator(mediaDetailsInput)
    .handler(({ data }) => loadMediaDetails(data));

export const mediaDetailsQueryOptions = (input: MediaDetailsInput) => queryOptions({
    queryKey: [ 'tmdb', 'media-details', input ],
    queryFn: ({ signal }) => getMediaDetails({ data: input, signal }),
    staleTime: FRESHNESS.details.staleTime
});

// Рекомендації й схожі: наступні сторінки. Першу сторінку рекомендацій уже
// несуть деталі, склеювання сторінок — у сторінковій зміні.
export const mediaPageInput = z.object({
    media,
    id,
    page,
    locale
});

export type MediaPageInput = z.infer<typeof mediaPageInput>;

export const getRecommendations = createServerFn()
    .validator(mediaPageInput)
    .handler(({ data }) => loadRecommendations(data));

export const recommendationsQueryOptions = (input: MediaPageInput) => queryOptions({
    queryKey: [ 'tmdb', 'recommendations', input ],
    queryFn: ({ signal }) => getRecommendations({ data: input, signal }),
    staleTime: FRESHNESS.details.staleTime
});

export const getSimilar = createServerFn()
    .validator(mediaPageInput)
    .handler(({ data }) => loadSimilar(data));

export const similarQueryOptions = (input: MediaPageInput) => queryOptions({
    queryKey: [ 'tmdb', 'similar', input ],
    queryFn: ({ signal }) => getSimilar({ data: input, signal }),
    staleTime: FRESHNESS.details.staleTime
});

// Відгуки — без мови: вони завжди англійською, en і uk ділять запис кешу.
export const reviewsInput = z.object({
    media,
    id,
    page
});

export type ReviewsInput = z.infer<typeof reviewsInput>;

export const getReviews = createServerFn()
    .validator(reviewsInput)
    .handler(({ data }) => loadReviews(data));

export const reviewsQueryOptions = (input: ReviewsInput) => queryOptions({
    queryKey: [ 'tmdb', 'reviews', input ],
    queryFn: ({ signal }) => getReviews({ data: input, signal }),
    staleTime: FRESHNESS.details.staleTime
});

export const recommendationsInfiniteQueryOptions = (input: MediaDetailsInput, first: { page: Page<MediaCard>, updatedAt: number }) =>
    infiniteQueryOptions({
        queryKey: [ 'tmdb', 'recommendations-infinite', input ],
        queryFn: ({ pageParam, signal }) => getRecommendations({ data: { ...input, page: pageParam }, signal }),
        initialPageParam: 1,
        getNextPageParam: last => (last.page < last.totalPages ? last.page + 1 : undefined),
        initialData: { pages: [ first.page ], pageParams: [ 1 ] },
        initialDataUpdatedAt: first.updatedAt,
        staleTime: FRESHNESS.details.staleTime
    });

// Усі відгуки тайтлу одним записом, що росте сторінками TMDB (D4). Без мови,
// як `reviewsQueryOptions`, і без `initialData`: першу сторінку приносить
// `loader` (`prefetchInfiniteQuery`, 👤 8.2) або сам запит у браузері.
// Сторінка й `Reviews` беруть ці опції — кеш спільний (D2).
export type ReviewsListInput = Omit<ReviewsInput, 'page'>;

export const reviewsInfiniteQueryOptions = (input: ReviewsListInput) => infiniteQueryOptions({
    queryKey: [ 'tmdb', 'reviews-infinite', input ],
    queryFn: ({ pageParam, signal }) => getReviews({ data: { ...input, page: pageParam }, signal }),
    initialPageParam: 1,
    getNextPageParam: (last: Page<Review>) => (last.page < last.totalPages ? last.page + 1 : undefined),
    staleTime: FRESHNESS.details.staleTime
});
