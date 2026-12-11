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
import { personInput, personQueryOptions } from './person';
import { loadPerson } from './person.server';

vi.mock('./cache.server', () => {
    return { cacheFor: vi.fn() };
});

beforeEach(() => {
    vi.mocked(cacheFor).mockClear();
});

const fassbender = { id: 17288, locale: 'en' } as const;

async function failureOf(promise: Promise<unknown>): Promise<unknown> {
    try {
        await promise;
    } catch (error) {
        return error;
    }

    throw new Error('expected the call to fail');
}

function servePerson(raw: unknown) {
    server.use(http.get(`${ env.TMDB_API_URL }/person/17288`, () => {
        return HttpResponse.json(raw as Record<string, unknown>);
    }));
}

test('input: a positive id and a locale', () => {
    expect(personInput.safeParse(fassbender).success).toBe(true);
    expect(personInput.safeParse({ ...fassbender, id: 0 }).success).toBe(false);
});

describe('loadPerson', () => {
    test('one request with credits, ids, images and translations; details freshness', async () => {
        const requests: URL[] = [];

        server.use(recordingTmdbHandler(requests));
        await loadPerson(fassbender);

        expect(requests).toHaveLength(1);
        expect(requests[ 0 ]!.searchParams.get('append_to_response')).toBe('combined_credits,external_ids,images,translations');
        expect(cacheFor).toHaveBeenCalledWith('details');
    });

    test('the person view model in the page language', async () => {
        expect(await loadPerson({ ...fassbender, locale: 'uk' })).toMatchObject({
            id: 17288,
            name: 'Майкл Фассбендер',
            department: 'Acting',
            birthday: '1977-04-02',
            deathday: null,
            homepage: null,
            socialLinks: [
                { provider: 'imdb', url: 'https://www.imdb.com/name/nm1055413' },
                { provider: 'wikidata', url: 'https://www.wikidata.org/wiki/Q57147' }
            ]
        });
    });

    test('photos keep their votes', async () => {
        const raw = readFixture('person-17288.en.json');
        const photos = (await loadPerson(fassbender)).photos;

        expect(photos).toHaveLength(raw.images.profiles.length);
        expect(photos[ 0 ]).toEqual({
            path: raw.images.profiles[ 0 ].file_path,
            width: raw.images.profiles[ 0 ].width,
            height: raw.images.profiles[ 0 ].height,
            score: raw.images.profiles[ 0 ].vote_average,
            voteCount: raw.images.profiles[ 0 ].vote_count
        });
    });

    test('TikTok and YouTube links', async () => {
        const raw = readFixture('person-17288.en.json');

        Object.assign(raw.external_ids, { tiktok_id: 'fassbender', youtube_id: '@fassbender' });
        servePerson(raw);

        expect((await loadPerson(fassbender)).socialLinks).toEqual(expect.arrayContaining([
            { provider: 'tiktok', url: 'https://www.tiktok.com/@fassbender' },
            { provider: 'youtube', url: 'https://www.youtube.com/@fassbender' }
        ]));
    });

    test('an empty Ukrainian biography falls back to English', async () => {
        const raw = readFixture('person-17288.uk.json');
        const english = raw.translations.translations.find((item: { iso_639_1: string }) => item.iso_639_1 === 'en');

        raw.biography = '';
        servePerson(raw);

        expect((await loadPerson({ ...fassbender, locale: 'uk' })).biography).toBe(english.data.biography);
    });

    test('an unknown person is not found', async () => {
        expect(isNotFound(await failureOf(loadPerson({ ...fassbender, id: 99999999 })))).toBe(true);
    });
});

describe('filmography', () => {
    test('a title with two characters is one cast credit', async () => {
        const raw = readFixture('person-17288.en.json');
        const role = raw.combined_credits.cast.find((credit: { media_type: string }) => credit.media_type === 'movie');

        raw.combined_credits.cast.push({ ...role, credit_id: 'x', character: 'Another' });
        servePerson(raw);

        const cast = (await loadPerson(fassbender)).filmography.cast;

        expect(cast.filter(credit => credit.key === `movie-${ role.id }`)).toEqual([
            expect.objectContaining({ character: `${ role.character } / Another` })
        ]);
        expect(cast).toHaveLength(raw.combined_credits.cast.length - 1);
    });

    test('several jobs in one department are one crew credit', async () => {
        const raw = readFixture('person-17288.en.json');
        const job = raw.combined_credits.crew[ 0 ];

        raw.combined_credits.crew.push(
            { ...job, credit_id: 'p', job: 'Producer' },
            { ...job, credit_id: 'q', job: job.job }
        );
        servePerson(raw);

        const department = (await loadPerson(fassbender)).filmography.crew.find(group => group.department === job.department)!;

        expect(department.credits.filter(credit => credit.key === `${ job.media_type }-${ job.id }`)).toEqual([
            expect.objectContaining({ jobs: [ job.job, 'Producer' ] })
        ]);
    });

    test('a TV role has its episode count and the date of the first episode with the person', async () => {
        const cast = (await loadPerson(fassbender)).filmography.cast;

        expect(cast.find(credit => credit.key === 'tv-2224')).toMatchObject({
            media: 'tv',
            episodeCount: 1,
            date: '2012-06-06'
        });
        expect(cast.filter(credit => credit.media === 'movie').every(credit => credit.episodeCount === null)).toBe(true);
    });

    test('credits are sorted by date, newest first, undated last', async () => {
        const { cast, crew } = (await loadPerson(fassbender)).filmography;

        for (const credits of [ cast, ...crew.map(group => group.credits) ]) {
            const dates = credits.map(credit => credit.date);
            const dated = dates.filter(value => value !== null);

            expect(dated).toEqual([ ...dated ].sort().reverse());
            expect(dates.slice(dated.length).every(value => value === null)).toBe(true);
        }
    });

    test('crew credits sit in their real departments', async () => {
        const raw = readFixture('person-17288.en.json');
        const departments = new Set(raw.combined_credits.crew.map((credit: { department: string }) => credit.department));

        expect(new Set((await loadPerson(fassbender)).filmography.crew.map(group => group.department))).toEqual(departments);
    });
});

test('query options: id and locale in the key; details freshness', () => {
    expect(hashKey(personQueryOptions(fassbender).queryKey))
        .not.toBe(hashKey(personQueryOptions({ ...fassbender, locale: 'uk' }).queryKey));
    expect(personQueryOptions(fassbender).staleTime).toBe(FRESHNESS.details.staleTime);
});
