import { afterEach, describe, expect, test } from 'vitest';

import { getLocale, overwriteGetLocale } from '@/paraglide/runtime';

import { episodeCode, seasonLabel, seasonQueries, seasonTitle } from './seasonQueries';

describe('seasonQueries', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('the season key carries id, season and language', () => {
        overwriteGetLocale(() => 'uk');

        expect(seasonQueries(1396, 1).season.queryKey).toEqual([ 'tmdb', 'season', { id: 1396, season: 1, locale: 'uk' } ]);
    });

    test('no episode in the address — no episode query', () => {
        expect(seasonQueries(1396, 1).episode).toBeNull();
    });

    test('the episode key carries id, season, episode and language', () => {
        overwriteGetLocale(() => 'en');

        expect(seasonQueries(1396, 1, 2).episode?.queryKey)
            .toEqual([ 'tmdb', 'episode', { id: 1396, season: 1, episode: 2, locale: 'en' } ]);
    });

    // Мова — у момент виклику: один модуль обслуговує запити обома мовами.
    test('the language is read on every call', () => {
        overwriteGetLocale(() => 'en');

        const en = seasonQueries(1396, 1, 1);

        overwriteGetLocale(() => 'uk');

        const uk = seasonQueries(1396, 1, 1);

        expect(uk.season.queryKey).not.toEqual(en.season.queryKey);
        expect(uk.episode?.queryKey).not.toEqual(en.episode?.queryKey);
    });
});

describe('seasonLabel and seasonTitle', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('season 0 is Specials', () => {
        overwriteGetLocale(() => 'en');

        expect(seasonLabel(0)).toBe('Specials');
        expect(seasonLabel(1)).toBe('Season 1');
    });

    test('in Ukrainian', () => {
        overwriteGetLocale(() => 'uk');

        expect(seasonLabel(1)).toBe('Сезон 1');
        expect(seasonLabel(0)).toBe('Спецвипуски');
    });

    test('the TMDB name wins; an empty one falls back to the label', () => {
        overwriteGetLocale(() => 'en');

        expect(seasonTitle({ name: 'Season 1', seasonNumber: 1 })).toBe('Season 1');
        expect(seasonTitle({ name: 'Minisodes', seasonNumber: 0 })).toBe('Minisodes');
        expect(seasonTitle({ name: '', seasonNumber: 3 })).toBe('Season 3');
        expect(seasonTitle({ name: '', seasonNumber: 0 })).toBe('Specials');
    });
});

describe('episodeCode', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('two digits, the letter in the page language', () => {
        overwriteGetLocale(() => 'en');

        expect(episodeCode(1)).toBe('E01');
        expect(episodeCode(12)).toBe('E12');
        expect(episodeCode(105)).toBe('E105');

        overwriteGetLocale(() => 'uk');

        expect(episodeCode(1)).toBe('Е01');
    });
});
