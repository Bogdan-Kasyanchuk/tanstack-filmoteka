import { isNotFound } from '@tanstack/react-router';
import { describe, expect, test } from 'vitest';

import { readFixture } from '../../../tests/fixtures/tmdb/lookup';
import { MAX_PAGE } from '../input';

import { type Page, card, ensurePageInRange, mediaCard, pageOf, personCard } from './cards';

const MEDIA_CARD_KEYS = [ 'adult', 'date', 'id', 'key', 'media', 'posterPath', 'score', 'title', 'voteCount' ];
const PERSON_CARD_KEYS = [ 'adult', 'department', 'id', 'key', 'media', 'name', 'profilePath' ];

const moviePage = pageOf(mediaCard('movie'));
const tvPage = pageOf(mediaCard('tv'));
const personPage = pageOf(personCard);
const mixedPage = pageOf(card);

describe('media cards on real TMDB lists', () => {
    test('movie/popular: a page of movie cards with only the fields we show', () => {
        const raw = readFixture('movie-popular.en.json');
        const page = moviePage.parse(raw);
        const first = page.results[ 0 ]!;

        expect(page.page).toBe(1);
        expect(page.totalResults).toBe(raw.total_results);
        expect(page.results).toHaveLength(raw.results.length);
        expect(Object.keys(first).sort()).toEqual(MEDIA_CARD_KEYS);
        expect(first).toMatchObject({
            key: `movie-${ raw.results[ 0 ].id }`,
            media: 'movie',
            id: raw.results[ 0 ].id,
            title: raw.results[ 0 ].title,
            date: raw.results[ 0 ].release_date
        });
    });

    test('movie/popular in uk keeps the Ukrainian titles', () => {
        const raw = readFixture('movie-popular.uk.json');
        const titles = moviePage.parse(raw).results.map(item => item.title);

        expect(titles).toEqual(raw.results.map((item: { title: string }) => item.title));
        expect(titles.some(title => /[а-яіїєґ]/i.test(title))).toBe(true);
    });

    test('tv/popular: title from `name`, date from `first_air_date`', () => {
        const raw = readFixture('tv-popular.en.json');
        const first = tvPage.parse(raw).results[ 0 ]!;

        expect(Object.keys(first).sort()).toEqual(MEDIA_CARD_KEYS);
        expect(first).toMatchObject({
            key: `tv-${ raw.results[ 0 ].id }`,
            media: 'tv',
            title: raw.results[ 0 ].name,
            date: raw.results[ 0 ].first_air_date
        });
    });

    test('person/popular: person cards', () => {
        const raw = readFixture('person-popular.en.json');
        const first = personPage.parse(raw).results[ 0 ]!;

        expect(Object.keys(first).sort()).toEqual(PERSON_CARD_KEYS);
        expect(first).toMatchObject({
            key: `person-${ raw.results[ 0 ].id }`,
            media: 'person',
            name: raw.results[ 0 ].name,
            department: raw.results[ 0 ].known_for_department
        });
    });

    test('trending/all/day: each card by its own media type', () => {
        const raw = readFixture('trending-all-day.en.json');
        const page = mixedPage.parse(raw);

        expect(page.results.map(item => item.media))
            .toEqual(raw.results.map((item: { media_type: string }) => item.media_type));

        for (const item of page.results) {
            expect(Object.keys(item).sort()).toEqual(item.media === 'person' ? PERSON_CARD_KEYS : MEDIA_CARD_KEYS);
        }
    });

    test('trending person entries become person cards', () => {
        const raw = readFixture('trending-all-day.en.json');

        raw.results.push({ ...readFixture('person-popular.en.json').results[ 0 ], media_type: 'person' });

        expect(mixedPage.parse(raw).results.at(-1)).toMatchObject({ media: 'person' });
    });
});

describe('unknown values become null', () => {
    test('"" poster and date → null; an empty title falls back to the original', () => {
        const raw = readFixture('movie-popular.en.json');

        Object.assign(raw.results[ 0 ], { poster_path: '', release_date: '', title: '', original_title: 'Original' });

        expect(moviePage.parse(raw).results[ 0 ]).toMatchObject({ posterPath: null, date: null, title: 'Original' });
    });

    test('vote_count 0 → score null, not 0', () => {
        const raw = readFixture('tv-popular.en.json');

        Object.assign(raw.results[ 0 ], { vote_average: 0, vote_count: 0 });

        expect(tvPage.parse(raw).results[ 0 ]).toMatchObject({ score: null, voteCount: 0 });
    });
});

describe('keys and duplicates', () => {
    test('a movie and a show with the same id get different keys and both stay', () => {
        const raw = readFixture('trending-all-day.en.json');
        const movie = raw.results.find((item: { media_type: string }) => item.media_type === 'movie');
        const show = raw.results.find((item: { media_type: string }) => item.media_type === 'tv');

        show.id = movie.id;

        const keys = mixedPage.parse(raw).results.map(item => item.key);

        expect(keys).toContain(`movie-${ movie.id }`);
        expect(keys).toContain(`tv-${ movie.id }`);
    });

    test('a record repeated in one response is kept once, in its first position', () => {
        const raw = readFixture('movie-popular.en.json');
        const length = raw.results.length;

        raw.results.push(structuredClone(raw.results[ 0 ]));

        const keys = moviePage.parse(raw).results.map(item => item.key);

        expect(keys).toHaveLength(length);
        expect(new Set(keys).size).toBe(length);
        expect(keys[ 0 ]).toBe(`movie-${ raw.results[ 0 ].id }`);
    });
});

describe('pages', () => {
    test(`total pages are capped at ${ MAX_PAGE }`, () => {
        const raw = readFixture('movie-popular.en.json');

        raw.total_pages = 9000;

        expect(moviePage.parse(raw).totalPages).toBe(MAX_PAGE);
    });

    test('a page past the results is not found', () => {
        const empty: Page<unknown> = { page: 2, totalPages: 1, totalResults: 3, results: [] };
        let error: unknown;

        try {
            ensurePageInRange(empty, 2);
        } catch (thrown) {
            error = thrown;
        }

        expect(isNotFound(error)).toBe(true);
    });

    test('an empty first page is an honest empty result', () => {
        expect(() => {
            ensurePageInRange({ page: 1, totalPages: 0, totalResults: 0, results: [] }, 1);
        }).not.toThrow();
    });

    test('a page with results is in range', () => {
        expect(() => {
            ensurePageInRange({ page: 3, totalPages: 3, totalResults: 41, results: [ 1 ] }, 3);
        }).not.toThrow();
    });
});
