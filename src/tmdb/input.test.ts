import { describe, expect, test } from 'vitest';

import { MAX_PAGE, id, locale, page, seasonNumber } from './input';

// Межі входу операцій — spec tmdb-data, «Validated operation input»; design.md, D2.
describe('operation input primitives', () => {
    test(`page is an integer from 1 to ${ MAX_PAGE }`, () => {
        expect(MAX_PAGE).toBe(500);
        expect(page.safeParse(1).success).toBe(true);
        expect(page.safeParse(500).success).toBe(true);

        for (const value of [ 0, 501, 1.5, '2' ]) {
            expect(page.safeParse(value).success).toBe(false);
        }
    });

    test('locale is en or uk', () => {
        expect(locale.safeParse('en').success).toBe(true);
        expect(locale.safeParse('uk').success).toBe(true);
        expect(locale.safeParse('de').success).toBe(false);
    });

    test('an id is a positive integer', () => {
        expect(id.safeParse(550).success).toBe(true);

        for (const value of [ 0, -1, 1.5, '550' ]) {
            expect(id.safeParse(value).success).toBe(false);
        }
    });

    test('a season number may be 0 — Specials', () => {
        expect(seasonNumber.safeParse(0).success).toBe(true);
        expect(seasonNumber.safeParse(-1).success).toBe(false);
        expect(seasonNumber.safeParse(1.5).success).toBe(false);
    });
});
