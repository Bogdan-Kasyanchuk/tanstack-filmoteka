import { describe, expect, test } from 'vitest';

import { FRESHNESS } from './freshness';

const HOUR = 60 * 60;
const DAY = 24 * HOUR;

// Числа — таблиця D10 (design.md) і вимога «Freshness and CDN caching».
describe('FRESHNESS', () => {
    test('has exactly three classes', () => {
        expect(Object.keys(FRESHNESS).sort()).toEqual([ 'details', 'list', 'search' ]);
    });

    test('list: an hour in the client, an hour on the CDN, a day of stale-while-revalidate', () => {
        expect(FRESHNESS.list).toEqual({
            staleTime: HOUR * 1000,
            cdn: { sMaxAge: HOUR, staleWhileRevalidate: DAY }
        });
    });

    test('details: a day in the client, a day on the CDN, a week of stale-while-revalidate', () => {
        expect(FRESHNESS.details).toEqual({
            staleTime: DAY * 1000,
            cdn: { sMaxAge: DAY, staleWhileRevalidate: 7 * DAY }
        });
    });

    test('search: five minutes in the client, never on the CDN', () => {
        expect(FRESHNESS.search).toEqual({
            staleTime: 5 * 60 * 1000,
            cdn: null
        });
    });
});
