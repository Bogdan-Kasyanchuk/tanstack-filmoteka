import { afterEach, describe, expect, test } from 'vitest';

import { detailsQueries } from '@/components/details/detailsQueries';
import { getLocale, overwriteGetLocale } from '@/paraglide/runtime';

import { similarQueries } from './similarQueries';

// Спільний запис деталей (page-similar, D2; spec «Similar shares title data
// with details»): ключ деталей тут мусить бути рівно тим, що на сторінці
// деталей, інакше перехід між ними мовчки зробить другий запит.
describe('similarQueries', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test.each([
        [ 'movie', 'en' ],
        [ 'movie', 'uk' ],
        [ 'tv', 'en' ],
        [ 'tv', 'uk' ]
    ] as const)('%s, %s: the details key is the one of the details page', (media, locale) => {
        overwriteGetLocale(() => locale);

        expect(similarQueries(media, 550, 2).details.queryKey).toEqual(detailsQueries(media, 550).details.queryKey);
    });

    test('the similar key carries media, id, page and language', () => {
        overwriteGetLocale(() => 'uk');

        expect(similarQueries('tv', 1396, 3).similar.queryKey).toEqual([ 'tmdb', 'similar', { media: 'tv', id: 1396, page: 3, locale: 'uk' } ]);
    });

    // Мова — у момент виклику: один модуль обслуговує запити обома мовами.
    test('the language is read on every call', () => {
        overwriteGetLocale(() => 'en');

        const en = similarQueries('movie', 550, 1);

        overwriteGetLocale(() => 'uk');

        const uk = similarQueries('movie', 550, 1);

        expect(uk.details.queryKey).not.toEqual(en.details.queryKey);
        expect(uk.similar.queryKey).not.toEqual(en.similar.queryKey);
    });
});
