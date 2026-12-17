import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

import { TMDB_NOT_FOUND, fixtureManifest, lookup } from './lookup';

const DETAILS_APPEND = 'credits,external_ids,videos,recommendations,similar,translations';

function params(entries: Record<string, string>) {
    return new URLSearchParams(entries);
}

describe('lookup', () => {
    test('a known request gets its fixture in the requested language', () => {
        const en = lookup('movie/550', params({ language: 'en-US', append_to_response: DETAILS_APPEND }));
        const uk = lookup('movie/550', params({ language: 'uk-UA', append_to_response: DETAILS_APPEND }));

        expect(en).toMatchObject({ status: 200, body: { id: 550, title: 'Fight Club' } });
        expect(uk).toMatchObject({ status: 200, body: { id: 550, title: 'Бійцівський клуб' } });
    });

    test('append_to_response tells the show apart from its season', () => {
        const show = lookup('tv/1396', params({ language: 'en-US', append_to_response: DETAILS_APPEND }));
        const season = lookup('tv/1396', params({ language: 'en-US', append_to_response: 'season/1' }));

        expect(show.body).toHaveProperty('credits');
        expect(show.body).not.toHaveProperty([ 'season/1' ]);
        expect(season.body).toHaveProperty([ 'season/1', 'episodes' ]);
    });

    test('the key and other params do not affect the match', () => {
        const result = lookup('/movie/popular/', params({ language: 'en-US', page: '1', api_key: 'whatever' }));

        expect(result).toMatchObject({ status: 200, body: { page: 1 } });
    });

    test('a request without a language matches a fixture recorded without one', () => {
        expect(lookup('tv/1396/season/1/translations', params({})).status).toBe(200);
    });

    test('details pages find trending of their type and TV reviews', () => {
        expect(lookup('trending/movie/day', params({ language: 'en-US', page: '1' })).status).toBe(200);
        expect(lookup('trending/tv/day', params({ language: 'uk-UA', page: '1' })).status).toBe(200);
        expect(lookup('tv/1396/reviews', params({ language: 'en-US', page: '1' })))
            .toMatchObject({ status: 200, body: { id: 1396, total_results: 8 } });
    });

    // Схожі 550 записані двома сторінками (page-similar, D9): кожна — своєю.
    // Сторінка без свого запису бере будь-який запис ресурсу, як і раніше.
    test('page picks its own fixture where several pages are recorded', () => {
        const first = lookup('movie/550/similar', params({ language: 'en-US', page: '1' }));
        const second = lookup('movie/550/similar', params({ language: 'en-US', page: '2' }));

        expect(first).toMatchObject({ status: 200, body: { page: 1 } });
        expect(second).toMatchObject({ status: 200, body: { page: 2 } });
        expect(lookup('tv/1396/similar', params({ language: 'uk-UA', page: '1' }))).toMatchObject({ status: 200, body: { page: 1 } });
        expect(lookup('movie/popular', params({ language: 'en-US', page: '2' }))).toMatchObject({ status: 200, body: { page: 1 } });
    });

    // S1E2 — крок «Next episode» сторінки сезону (page-season-episode-modal, D13).
    test('each recorded episode gets its own fixture; an unrecorded one is the TMDB 404', () => {
        const append = 'credits,external_ids,images,videos,translations';
        const second = lookup('tv/1396/season/1/episode/2', params({ language: 'uk-UA', append_to_response: append }));

        expect(second).toMatchObject({ status: 200, body: { episode_number: 2 } });
        expect(lookup('tv/1396/season/1/episode/99', params({ language: 'en-US', append_to_response: append })).status).toBe(404);
    });

    test('an unknown path is the TMDB 404', () => {
        expect(lookup('movie/99999999', params({ language: 'en-US' })))
            .toEqual({ status: 404, body: TMDB_NOT_FOUND });
    });

    test('a known path in an unrecorded language is a 404 too', () => {
        expect(lookup('movie/popular', params({ language: 'de-DE' })).status).toBe(404);
    });
});

test('every manifest entry points to an existing file', () => {
    const missing = fixtureManifest()
        .map(entry => entry.file)
        .filter(file => !existsSync(join(import.meta.dirname, file)));

    expect(fixtureManifest().length).toBeGreaterThan(0);
    expect(missing).toEqual([]);
});
