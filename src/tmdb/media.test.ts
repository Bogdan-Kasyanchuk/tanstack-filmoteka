import { hashKey } from '@tanstack/react-query';
import { isNotFound } from '@tanstack/react-router';
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/env.server';

import { readFixture } from '../../tests/fixtures/tmdb/lookup';
import { recordingTmdbHandler } from '../../tests/msw/tmdb';
import { server } from '../../tests/setup';

import { cacheFor } from './cache.server';
import { FRESHNESS } from './freshness';
import { mediaDetailsInput, mediaDetailsQueryOptions, reviewsInfiniteQueryOptions, reviewsInput, reviewsQueryOptions } from './media';
import { loadMediaDetails, loadRecommendations, loadReviews, loadSimilar } from './media.server';
import type { MediaCard, Page } from './schemas/cards';
import type { MovieDetails, TvDetails } from './schemas/media';

vi.mock('./cache.server', () => {
    return { cacheFor: vi.fn() };
});

beforeEach(() => {
    vi.mocked(cacheFor).mockClear();
});

const fightClub = { media: 'movie', id: 550, locale: 'en' } as const;
const breakingBad = { media: 'tv', id: 1396, locale: 'en' } as const;

async function failureOf(promise: Promise<unknown>): Promise<unknown> {
    try {
        await promise;
    } catch (error) {
        return error;
    }

    throw new Error('expected the call to fail');
}

// Підмінена відповідь деталей: фікстура + правка для крайового випадку.
function serveDetails(path: string, fixture: unknown) {
    server.use(http.get(`${ env.TMDB_API_URL }/${ path }`, () => {
        return HttpResponse.json(fixture as Record<string, unknown>);
    }));
}

async function movie(locale: 'en' | 'uk' = 'en') {
    return await loadMediaDetails({ ...fightClub, locale }) as MovieDetails;
}

async function show(locale: 'en' | 'uk' = 'en') {
    return await loadMediaDetails({ ...breakingBad, locale }) as TvDetails;
}

describe('mediaDetailsInput', () => {
    test('media is movie or tv, id is a positive integer', () => {
        expect(mediaDetailsInput.safeParse(fightClub).success).toBe(true);
        expect(mediaDetailsInput.safeParse({ ...fightClub, media: 'person' }).success).toBe(false);
        expect(mediaDetailsInput.safeParse({ ...fightClub, id: 0 }).success).toBe(false);
        expect(mediaDetailsInput.safeParse({ ...fightClub, id: '550' }).success).toBe(false);
    });
});

describe('loadMediaDetails: movie 550', () => {
    test('one request with credits, videos, ids, recommendations, similar and translations', async () => {
        const requests: URL[] = [];

        server.use(recordingTmdbHandler(requests));
        await loadMediaDetails({ ...fightClub, locale: 'uk' });

        expect(requests).toHaveLength(1);
        expect(requests[ 0 ]!.searchParams.get('append_to_response'))
            .toBe('credits,external_ids,videos,recommendations,similar,translations');
        expect(requests[ 0 ]!.searchParams.get('include_video_language')).toBe('uk,en,null');
    });

    test('the movie view model', async () => {
        const details = await movie();

        expect(details).toMatchObject({
            media: 'movie',
            id: 550,
            title: 'Fight Club',
            date: '1999-10-15',
            runtime: 139,
            genres: [ 'Drama', 'Thriller' ],
            originalLanguage: 'English',
            countries: [ 'Germany', 'United States' ],
            hasSimilar: true
        });
        expect(details.budget).toBeGreaterThan(0);
        expect(details.recommendations).toMatchObject({ page: 1, results: expect.any(Array) });
        expect(details.recommendations.results.length).toBeGreaterThan(0);
        expect(details.recommendations.results.every(item => item.media === 'movie')).toBe(true);
    });

    test('no raw TMDB fields', async () => {
        const json = JSON.stringify(await movie());

        for (const field of [ 'genre_ids', 'popularity', 'original_title', 'translations', 'credit_id', 'iso_639_1' ]) {
            expect(json).not.toContain(field);
        }
    });

    // O1: сирий TMDB лишається на сервері, у HTML іде лише view model.
    test('the view model is at most half the raw response', async () => {
        const raw = JSON.stringify(readFixture('movie-550.en.json'));
        const viewModel = JSON.stringify(await movie());

        expect(viewModel.length * 2).toBeLessThanOrEqual(raw.length);
    });

    test('0 runtime, budget and revenue are unknown — null', async () => {
        const raw = readFixture('movie-550.en.json');

        Object.assign(raw, { runtime: 0, budget: 0, revenue: 0 });
        serveDetails('movie/550', raw);

        expect(await movie()).toMatchObject({ runtime: null, budget: null, revenue: null });
    });

    test('countries and languages in Ukrainian', async () => {
        const details = await movie('uk');

        expect(details.countries).toEqual([ 'Німеччина', 'Сполучені Штати' ]);
        expect(details.originalLanguage).toBe('англійська');
        expect(details.spokenLanguages).toEqual([ 'англійська' ]);
    });

    test('an empty Ukrainian overview falls back to the English translation', async () => {
        const raw = readFixture('movie-550.uk.json');
        const english = raw.translations.translations.find((item: { iso_639_1: string }) => item.iso_639_1 === 'en');

        raw.overview = '';
        serveDetails('movie/550', raw);

        expect((await movie('uk')).overview).toBe(english.data.overview);
    });

    test('in English an empty overview stays null', async () => {
        const raw = readFixture('movie-550.en.json');

        raw.overview = '';
        serveDetails('movie/550', raw);

        expect((await movie()).overview).toBeNull();
    });

    test('social links are ready URLs', async () => {
        expect((await movie()).socialLinks).toEqual([
            { provider: 'imdb', url: 'https://www.imdb.com/title/tt0137523' },
            { provider: 'wikidata', url: 'https://www.wikidata.org/wiki/Q190050' },
            { provider: 'facebook', url: 'https://www.facebook.com/FightClub' }
        ]);
    });

    test('no similar titles — hasSimilar false', async () => {
        const raw = readFixture('movie-550.en.json');

        raw.similar = { page: 1, results: [], total_pages: 0, total_results: 0 };
        serveDetails('movie/550', raw);

        expect((await movie()).hasSimilar).toBe(false);
    });

    test('details freshness', async () => {
        await movie();

        expect(cacheFor).toHaveBeenCalledWith('details');
    });

    test('an unknown id is not found', async () => {
        expect(isNotFound(await failureOf(loadMediaDetails({ ...fightClub, id: 99999999 })))).toBe(true);
    });
});

describe('credits', () => {
    test('a director who also wrote: once in Directing, once in Writing, no duplicates', async () => {
        const raw = readFixture('movie-550.en.json');
        const director = raw.credits.crew.find((member: { job: string }) => member.job === 'Director');

        raw.credits.crew.push(
            { ...director, credit_id: 'a', department: 'Writing', job: 'Screenplay' },
            { ...director, credit_id: 'b' }
        );
        serveDetails('movie/550', raw);

        const crew = (await movie()).crew;
        const directing = crew.find(department => department.department === 'Directing')!;
        const writing = crew.find(department => department.department === 'Writing')!;

        expect(directing.people.filter(person => person.id === director.id)).toEqual([
            expect.objectContaining({ key: `person-${ director.id }`, jobs: [ 'Director' ] })
        ]);
        expect(writing.people.filter(person => person.id === director.id)).toEqual([
            expect.objectContaining({ jobs: [ 'Screenplay' ] })
        ]);
    });

    test('one person with several jobs in a department: one entry with all jobs', async () => {
        const raw = readFixture('movie-550.en.json');
        const duplicates = raw.credits.crew.filter((member: { id: number, department: string }) => {
            return member.id === 1368878 && member.department === 'Crew';
        });
        const crew = (await movie()).crew.find(department => department.department === 'Crew')!;

        expect(duplicates).toHaveLength(2);
        expect(crew.people.filter(person => person.id === 1368878)).toEqual([
            expect.objectContaining({ jobs: [ ...new Set(duplicates.map((member: { job: string }) => member.job)) ] })
        ]);
    });

    test('every crew member is in a department, none is cut off', async () => {
        const raw = readFixture('movie-550.en.json');
        const crew = (await movie()).crew;
        const pairs = new Set(raw.credits.crew.map((member: { id: number, department: string }) => `${ member.department }:${ member.id }`));

        expect(crew.reduce((count, department) => count + department.people.length, 0)).toBe(pairs.size);
    });

    test('an actor with two characters appears once', async () => {
        const raw = readFixture('movie-550.en.json');
        const lead = raw.credits.cast[ 0 ];

        raw.credits.cast.push({ ...lead, credit_id: 'x', character: 'Jack' });
        serveDetails('movie/550', raw);

        const cast = (await movie()).cast;

        expect(cast.filter(member => member.id === lead.id)).toEqual([
            expect.objectContaining({ character: `${ lead.character } / Jack` })
        ]);
        expect(cast).toHaveLength(raw.credits.cast.length - 1);
    });
});

describe('videos', () => {
    test('YouTube only: Trailer → Teaser → Clip → the rest, newer first', async () => {
        const raw = readFixture('movie-550.en.json');
        const video = (key: string, type: string, publishedAt: string, site = 'YouTube') => {
            return { key, name: key, site, type, published_at: publishedAt, iso_639_1: 'en', official: true };
        };

        raw.videos.results = [
            video('featurette', 'Featurette', '2024-01-01T00:00:00.000Z'),
            video('clip', 'Clip', '2024-01-01T00:00:00.000Z'),
            video('old-trailer', 'Trailer', '1999-01-01T00:00:00.000Z'),
            video('vimeo', 'Trailer', '2025-01-01T00:00:00.000Z', 'Vimeo'),
            video('teaser', 'Teaser', '2000-01-01T00:00:00.000Z'),
            video('new-trailer', 'Trailer', '2019-10-15T00:00:00.000Z')
        ];
        serveDetails('movie/550', raw);

        expect((await movie()).videos.map(item => item.key))
            .toEqual([ 'new-trailer', 'old-trailer', 'teaser', 'clip', 'featurette' ]);
    });
});

describe('loadMediaDetails: tv 1396', () => {
    test('the show view model: seasons, creators, networks', async () => {
        const raw = readFixture('tv-1396.en.json');
        const details = await show();

        expect(details).toMatchObject({
            media: 'tv',
            id: 1396,
            title: 'Breaking Bad',
            date: '2008-01-20',
            lastAirDate: '2013-09-29',
            numberOfSeasons: 5,
            numberOfEpisodes: 62,
            showType: 'Scripted',
            creators: [ expect.objectContaining({ id: 66633, key: 'person-66633' }) ],
            networks: [ expect.objectContaining({ id: 174, name: 'AMC', country: 'United States' }) ]
        });
        expect(details.seasons).toHaveLength(raw.seasons.length);
        expect(details.seasons[ 0 ]).toMatchObject({ seasonNumber: 0, episodeCount: raw.seasons[ 0 ].episode_count });
        expect(details.recommendations.results.every(item => item.media === 'tv')).toBe(true);
    });

    test('a show from US in Ukrainian: «Сполучені Штати», network country too', async () => {
        const details = await show('uk');

        expect(details.countries).toContain('Сполучені Штати');
        expect(details.networks[ 0 ]!.country).toBe('Сполучені Штати');
    });

    test('a show of no production countries takes origin_country', async () => {
        const raw = readFixture('tv-1396.uk.json');

        raw.production_countries = [];
        serveDetails('tv/1396', raw);

        expect((await show('uk')).countries).toEqual([ 'Сполучені Штати' ]);
    });
});

describe('mediaDetailsQueryOptions', () => {
    test('media, id and locale in the key; details freshness', () => {
        const en = mediaDetailsQueryOptions(fightClub);
        const uk = mediaDetailsQueryOptions({ ...fightClub, locale: 'uk' });
        const tv = mediaDetailsQueryOptions({ ...fightClub, media: 'tv' });

        expect(hashKey(en.queryKey)).not.toBe(hashKey(uk.queryKey));
        expect(hashKey(en.queryKey)).not.toBe(hashKey(tv.queryKey));
        expect(en.staleTime).toBe(FRESHNESS.details.staleTime);
    });
});

describe('recommendations and similar', () => {
    test('page 2 of recommendations', async () => {
        const raw = readFixture('movie-550-recommendations-p2.uk.json');
        const page = await loadRecommendations({ ...fightClub, locale: 'uk', page: 2 });

        expect(page.page).toBe(2);
        expect(page.results.map(item => item.id)).toEqual(raw.results.map((item: { id: number }) => item.id));
        expect(cacheFor).toHaveBeenCalledWith('details');
    });

    test('page 2 of similar: cards of the same media', async () => {
        const page = await loadSimilar({ ...fightClub, page: 2 });

        expect(page.page).toBe(2);
        expect(page.results.every(item => item.media === 'movie')).toBe(true);
    });

    test('a page past the results is not found', async () => {
        server.use(http.get(`${ env.TMDB_API_URL }/movie/550/similar`, () => {
            return HttpResponse.json({ page: 9, results: [], total_pages: 2, total_results: 40 });
        }));

        expect(isNotFound(await failureOf(loadSimilar({ ...fightClub, page: 9 })))).toBe(true);
    });
});

describe('reviews', () => {
    const reviews = { media: 'movie', id: 550, page: 1 } as const;

    test('input has no locale', () => {
        expect(reviewsInput.parse({ ...reviews, locale: 'uk' })).toEqual(reviews);
    });

    test('always asked in en-US', async () => {
        const requests: URL[] = [];

        server.use(recordingTmdbHandler(requests));
        await loadReviews(reviews);

        expect(requests[ 0 ]!.searchParams.get('language')).toBe('en-US');
        expect(cacheFor).toHaveBeenCalledWith('details');
    });

    test('a review without a rating keeps null; others keep their rating', async () => {
        const raw = readFixture('movie-550-reviews.en.json');
        const page = await loadReviews(reviews);

        expect(page.results).toHaveLength(raw.results.length);
        expect(page.results[ 0 ]).toMatchObject({ id: raw.results[ 0 ].id, rating: null, author: { name: 'Goddard' } });
        expect(page.results[ 1 ]).toMatchObject({ rating: 9, author: { name: 'Brett Pascoe', username: 'SneekyNuts' } });
    });

    test('a "/https://…" avatar becomes an absolute URL; a TMDB path stays', async () => {
        const raw = readFixture('movie-550-reviews.en.json');

        raw.results[ 0 ].author_details.avatar_path = '/https://secure.gravatar.com/avatar/abc.jpg';
        raw.results[ 1 ].author_details.avatar_path = '/mwR7rFHoDcobAx1i61I3skzMW3U.jpg';
        serveDetails('movie/550/reviews', raw);

        const page = await loadReviews(reviews);

        expect(page.results[ 0 ]!.author.avatarPath).toBe('https://secure.gravatar.com/avatar/abc.jpg');
        expect(page.results[ 1 ]!.author.avatarPath).toBe('/mwR7rFHoDcobAx1i61I3skzMW3U.jpg');
    });

    // Баг 5.6: розмітка авторів розібрана в схемі.
    test('the text comes as runs without markup', async () => {
        const page = await loadReviews(reviews);
        const contentOf = (name: string) => page.results.find(review => review.author.name === name)!.content;

        expect(contentOf('Brett Pascoe')).toHaveLength(1);
        expect(contentOf('r96sk')).toContainEqual({ text: '\'Fight Club\'', em: true });
        expect(contentOf('Wuchak')[ 0 ]).toEqual({
            text: 'Finding enlightenment thru beating each other to a pulp', strong: true, em: true
        });

        for (const run of page.results.flatMap(review => review.content)) {
            expect(run.text).not.toMatch(/<em>|\*\*/);
        }
    });

    test('a page past the results is not found', async () => {
        serveDetails('movie/550/reviews', { id: 550, page: 3, results: [], total_pages: 1, total_results: 14 });

        expect(isNotFound(await failureOf(loadReviews({ ...reviews, page: 3 })))).toBe(true);
    });

    test('one cache entry whatever the page language; details freshness', () => {
        const options = reviewsQueryOptions(reviews);

        expect(JSON.stringify(options.queryKey)).not.toMatch(/"(en|uk)"/);
        expect(options.staleTime).toBe(FRESHNESS.details.staleTime);
    });
});

// Червоні тести 👤-задачі 6.2 (spec «Recommendations with load more»; D3;
// баг 4.1). Опції читаються через вузький тип: тест мусить компілюватися й
// до того, як `recommendationsInfiniteQueryOptions` з'явиться в `./media`.
type InfiniteOptionsUnderTest = (
    input: typeof fightClub,
    first: { page: Page<MediaCard>, updatedAt: number }
) => {
    queryKey: unknown,
    initialPageParam?: unknown,
    getNextPageParam?: (last: Page<MediaCard>, all: Page<MediaCard>[], lastParam: number, allParams: number[]) => unknown,
    initialData?: { pages: Page<MediaCard>[], pageParams: unknown[] },
    initialDataUpdatedAt?: number,
    staleTime?: unknown
};

async function recommendationsInfinite() {
    const module = await import('./media') as unknown as { recommendationsInfiniteQueryOptions?: InfiniteOptionsUnderTest };

    expect(module.recommendationsInfiniteQueryOptions, 'recommendationsInfiniteQueryOptions is exported').toBeTypeOf('function');

    return module.recommendationsInfiniteQueryOptions!;
}

describe('recommendationsInfiniteQueryOptions', () => {
    const UPDATED_AT = 1_765_000_000_000;

    async function firstPage() {
        return (await loadMediaDetails(fightClub)).recommendations;
    }

    test('own key, details freshness, starts from page 1', async () => {
        const options = (await recommendationsInfinite())(fightClub, { page: await firstPage(), updatedAt: UPDATED_AT });

        expect(options.queryKey).toEqual([ 'tmdb', 'recommendations-infinite', fightClub ]);
        expect(options.initialPageParam).toBe(1);
        expect(options.staleTime).toBe(FRESHNESS.details.staleTime);
    });

    test('the first page from details is the initial data, fresh from when details came', async () => {
        const page = await firstPage();
        const options = (await recommendationsInfinite())(fightClub, { page, updatedAt: UPDATED_AT });

        expect(options.initialData?.pages[ 0 ]).toBe(page);
        expect(options.initialData?.pageParams).toEqual([ 1 ]);
        expect(options.initialDataUpdatedAt).toBe(UPDATED_AT);
    });

    test('next page — 2 after page 1 of 17, none after the last', async () => {
        const page = await firstPage();
        const options = (await recommendationsInfinite())(fightClub, { page, updatedAt: UPDATED_AT });
        const next = options.getNextPageParam;

        expect(page).toMatchObject({ page: 1, totalPages: 17 });
        expect(next?.(page, [ page ], 1, [ 1 ])).toBe(2);

        const last = { ...page, page: 17 };

        expect(next?.(last, [ page, last ], 17, [ 1, 17 ])).toBeUndefined();
    });
});

describe('reviewsInfiniteQueryOptions', () => {
    test('own key without the language, details freshness, starts from page 1', () => {
        const options = reviewsInfiniteQueryOptions({ media: 'movie', id: 550 });

        expect(options.queryKey).toEqual([ 'tmdb', 'reviews-infinite', { media: 'movie', id: 550 } ]);
        expect(options.initialPageParam).toBe(1);
        expect(options.staleTime).toBe(FRESHNESS.details.staleTime);
    });

    test('next page — 2 after page 1 of 3, none after the last', async () => {
        const first = await loadReviews({ media: 'movie', id: 550, page: 1 });
        const next = reviewsInfiniteQueryOptions({ media: 'movie', id: 550 }).getNextPageParam;

        expect(first).toMatchObject({ page: 1, totalPages: 1 });
        expect(next({ ...first, totalPages: 3 }, [ first ], 1, [ 1 ])).toBe(2);
        expect(next(first, [ first ], 1, [ 1 ])).toBeUndefined();
    });
});
