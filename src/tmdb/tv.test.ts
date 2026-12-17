import { hashKey } from '@tanstack/react-query';
import { isNotFound } from '@tanstack/react-router';
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { env } from '@/env.server';

import { readFixture } from '../../tests/fixtures/tmdb/lookup';
import { recordingTmdbHandler, tmdbPath } from '../../tests/msw/tmdb';
import { server } from '../../tests/setup';

import { cacheFor } from './cache.server';
import { FRESHNESS } from './freshness';
import { episodeInput, episodeQueryOptions, seasonInput, seasonQueryOptions } from './tv';
import { loadEpisode, loadSeason } from './tv.server';

vi.mock('./cache.server', () => {
    return { cacheFor: vi.fn() };
});

beforeEach(() => {
    vi.mocked(cacheFor).mockClear();
});

const seasonOne = { id: 1396, season: 1, locale: 'en' } as const;
const pilot = { id: 1396, season: 1, episode: 1, locale: 'en' } as const;

async function failureOf(promise: Promise<unknown>): Promise<unknown> {
    try {
        await promise;
    } catch (error) {
        return error;
    }

    throw new Error('expected the call to fail');
}

describe('input', () => {
    test('season 0 (Specials) is a season; negative is not', () => {
        expect(seasonInput.safeParse({ ...seasonOne, season: 0 }).success).toBe(true);
        expect(seasonInput.safeParse({ ...seasonOne, season: -1 }).success).toBe(false);
    });

    test('an episode number is a positive integer', () => {
        expect(episodeInput.safeParse(pilot).success).toBe(true);
        expect(episodeInput.safeParse({ ...pilot, episode: 0 }).success).toBe(false);
        expect(episodeInput.safeParse({ ...pilot, id: -5 }).success).toBe(false);
    });
});

describe('loadSeason', () => {
    test('the season with the show title and year, in one request', async () => {
        const requests: URL[] = [];

        server.use(recordingTmdbHandler(requests));

        const season = await loadSeason(seasonOne);
        const raw = readFixture('tv-1396-season-1.en.json')[ 'season/1' ];

        expect(requests.map(tmdbPath)).toEqual([ 'tv/1396' ]);
        expect(requests[ 0 ]!.searchParams.get('append_to_response')).toBe('season/1');
        expect(season).toMatchObject({
            show: { id: 1396, title: 'Breaking Bad', year: 2008 },
            seasonNumber: 1,
            name: raw.name,
            date: raw.air_date
        });
        expect(season.episodes).toHaveLength(raw.episodes.length);
        expect(cacheFor).toHaveBeenCalledWith('details');
    });

    test('the show backdrop comes with the season (D9)', async () => {
        const season = await loadSeason(seasonOne);
        const fixture = readFixture('tv-1396-season-1.en.json');

        expect(season.show.backdropPath).toBe(fixture.backdrop_path);
        expect(season.show.backdropPath).toMatch(/^\/.+\.jpg$/);
    });

    test('episode cards carry no overview, crew or guests', async () => {
        const season = await loadSeason(seasonOne);

        expect(Object.keys(season.episodes[ 0 ]!).sort()).toEqual([
            'date', 'episodeType', 'key', 'name', 'number', 'runtime', 'score', 'seasonNumber', 'stillPath', 'voteCount'
        ]);
        expect(season.episodes[ 0 ]).toMatchObject({ key: 'episode-1-1', number: 1, runtime: 59 });
    });

    test('a season the show does not have is not found', async () => {
        // Так відповідає справжній TMDB: 200 без ключа `season/99` (перевірено 2026-12-11).
        server.use(http.get(`${ env.TMDB_API_URL }/tv/1396`, () => {
            return HttpResponse.json(readFixture('tv-1396.en.json'));
        }));

        expect(isNotFound(await failureOf(loadSeason({ ...seasonOne, season: 99 })))).toBe(true);
    });

    test('an unknown show is not found', async () => {
        expect(isNotFound(await failureOf(loadSeason({ ...seasonOne, id: 99999999 })))).toBe(true);
    });

    test('an empty Ukrainian season overview: one extra request for translations', async () => {
        const raw = readFixture('tv-1396-season-1.uk.json');
        const english = readFixture('tv-1396-season-1-translations.json').translations
            .find((item: { iso_639_1: string }) => item.iso_639_1 === 'en');
        const requests: URL[] = [];

        raw[ 'season/1' ].overview = '';
        // Спеціальний обробник перший: MSW бере перший, що підійшов.
        server.use(http.get(`${ env.TMDB_API_URL }/tv/1396`, () => {
            return HttpResponse.json(raw);
        }), recordingTmdbHandler(requests));

        const season = await loadSeason({ ...seasonOne, locale: 'uk' });

        expect(requests.map(tmdbPath)).toEqual([ 'tv/1396/season/1/translations' ]);
        expect(season.overview).toBe(english.data.overview);
    });

    test('no translations request when the Ukrainian overview is there', async () => {
        const requests: URL[] = [];

        server.use(recordingTmdbHandler(requests));
        await loadSeason({ ...seasonOne, locale: 'uk' });

        expect(requests.map(tmdbPath)).toEqual([ 'tv/1396' ]);
    });
});

describe('loadEpisode', () => {
    test('one request with credits, ids, images, videos, translations and image languages', async () => {
        const requests: URL[] = [];

        server.use(recordingTmdbHandler(requests));
        await loadEpisode({ ...pilot, locale: 'uk' });

        expect(requests.map(tmdbPath)).toEqual([ 'tv/1396/season/1/episode/1' ]);
        expect(requests[ 0 ]!.searchParams.get('append_to_response')).toBe('credits,external_ids,images,videos,translations');
        expect(requests[ 0 ]!.searchParams.get('include_image_language')).toBe('uk,en,null');
        expect(cacheFor).toHaveBeenCalledWith('details');
    });

    test('crew by department, cast with guests marked, stills, IMDb and Wikidata', async () => {
        const raw = readFixture('tv-1396-s1e1.uk.json');
        const details = await loadEpisode({ ...pilot, locale: 'uk' });

        expect(details).toMatchObject({ number: 1, seasonNumber: 1, runtime: raw.runtime });
        expect(details.crew.flatMap(department => department.people).length).toBeGreaterThan(0);
        expect(details.cast.filter(member => !member.guest)).toHaveLength(raw.credits.cast.length);
        expect(details.cast.filter(member => member.guest)).toHaveLength(raw.credits.guest_stars.length);
        expect(details.cast.findIndex(member => member.guest))
            .toBe(raw.credits.cast.length);
        expect(details.stills).toHaveLength(raw.images.stills.length);
        expect(details.stills[ 0 ]).toEqual({
            path: raw.images.stills[ 0 ].file_path,
            width: raw.images.stills[ 0 ].width,
            height: raw.images.stills[ 0 ].height,
            score: raw.images.stills[ 0 ].vote_average,
            voteCount: raw.images.stills[ 0 ].vote_count
        });
        expect(details.socialLinks).toEqual([
            { provider: 'imdb', url: 'https://www.imdb.com/title/tt0959621' },
            { provider: 'wikidata', url: 'https://www.wikidata.org/wiki/Q14625947' }
        ]);
    });

    test('a guest who is also in the regular cast appears once, as regular', async () => {
        const raw = readFixture('tv-1396-s1e1.en.json');

        raw.credits.guest_stars.push({ ...raw.credits.cast[ 0 ], credit_id: 'g' });
        server.use(http.get(`${ env.TMDB_API_URL }/tv/1396/season/1/episode/1`, () => {
            return HttpResponse.json(raw);
        }));

        const cast = (await loadEpisode(pilot)).cast;

        expect(cast.filter(member => member.id === raw.credits.cast[ 0 ].id)).toEqual([
            expect.objectContaining({ guest: false })
        ]);
    });

    test('unknown runtime is null; empty Ukrainian overview falls back to English', async () => {
        const raw = readFixture('tv-1396-s1e1.uk.json');
        const english = raw.translations.translations.find((item: { iso_639_1: string }) => item.iso_639_1 === 'en');

        Object.assign(raw, { runtime: null, overview: '' });
        server.use(http.get(`${ env.TMDB_API_URL }/tv/1396/season/1/episode/1`, () => {
            return HttpResponse.json(raw);
        }));

        expect(await loadEpisode({ ...pilot, locale: 'uk' })).toMatchObject({ runtime: null, overview: english.data.overview });
    });

    test('an unknown episode is not found', async () => {
        expect(isNotFound(await failureOf(loadEpisode({ ...pilot, episode: 99 })))).toBe(true);
    });
});

describe('query options', () => {
    test('every input value in the key; details freshness', () => {
        expect(hashKey(seasonQueryOptions(seasonOne).queryKey))
            .not.toBe(hashKey(seasonQueryOptions({ ...seasonOne, season: 2 }).queryKey));
        expect(hashKey(episodeQueryOptions(pilot).queryKey))
            .not.toBe(hashKey(episodeQueryOptions({ ...pilot, locale: 'uk' }).queryKey));
        expect(seasonQueryOptions(seasonOne).staleTime).toBe(FRESHNESS.details.staleTime);
        expect(episodeQueryOptions(pilot).staleTime).toBe(FRESHNESS.details.staleTime);
    });
});
