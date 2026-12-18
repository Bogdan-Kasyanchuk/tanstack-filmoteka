import { afterEach, describe, expect, test } from 'vitest';

import { getLocale, overwriteGetLocale } from '@/paraglide/runtime';
import { trendingQueryOptions } from '@/tmdb/lists';

import { personQueries } from './personQueries';

// page-person, D1.

describe('personQueries', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('the person key carries id and language', () => {
        overwriteGetLocale(() => 'uk');

        expect(personQueries(17288).person.queryKey).toEqual([ 'tmdb', 'person', { id: 17288, locale: 'uk' } ]);
    });

    // O6: той самий запис кешу, що в `/trending?type=person` і на головній —
    // «All trending people today» не робить запиту.
    test('trending people share the cache with /trending?type=person', () => {
        overwriteGetLocale(() => 'en');

        expect(personQueries(17288).trending.queryKey)
            .toEqual(trendingQueryOptions({ type: 'person', time: 'day', page: 1, locale: 'en' }).queryKey);
    });

    // Мова — у момент виклику: один модуль обслуговує запити обома мовами.
    test('the language is read on every call', () => {
        overwriteGetLocale(() => 'en');

        const en = personQueries(17288);

        overwriteGetLocale(() => 'uk');

        const uk = personQueries(17288);

        expect(uk.person.queryKey).not.toEqual(en.person.queryKey);
        expect(uk.trending.queryKey).not.toEqual(en.trending.queryKey);
    });
});
