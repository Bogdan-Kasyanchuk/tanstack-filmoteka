import { afterEach, describe, expect, test } from 'vitest';

import { m } from '@/paraglide/messages';
import { getLocale, overwriteGetLocale } from '@/paraglide/runtime';

import { listTitle } from './listTitle';

// Заголовок документа сторінки списку (page-lists, D5; spec list-pages
// «List document title and description»). Шаблон « | Filmoteka» додає seo().

describe('listTitle', () => {
    test('first page — section and the current list', () => {
        expect(listTitle('Movies', [ 'Now playing' ], 1)).toBe('Movies: Now playing');
    });

    test('a page past the first gets its number', () => {
        expect(listTitle('Movies', [ 'Top rated' ], 2)).toBe('Movies: Top rated, page 2');
    });

    test('a section without filters', () => {
        expect(listTitle('People', [], 3)).toBe('People, page 3');
        expect(listTitle('People', [], 1)).toBe('People');
    });

    test('every filter is named', () => {
        expect(listTitle('Trending', [ 'This week', 'People' ], 1)).toBe('Trending: This week, People');
    });

    test('an explicit locale', () => {
        expect(listTitle('Фільми', [ 'З найвищим рейтингом' ], 2, 'uk')).toBe('Фільми: З найвищим рейтингом, сторінка 2');
    });

    describe('without a locale', () => {
        const original = getLocale;

        afterEach(() => {
            overwriteGetLocale(original);
        });

        // Мова — у момент виклику: head() на сервері обслуговує запити обома мовами.
        test('the language of the current page is used', () => {
            overwriteGetLocale(() => 'uk');

            const title = listTitle(m.nav_movies(), [ m.filter_top_rated() ], 2);

            expect(title).toBe('Фільми: З найвищим рейтингом, сторінка 2');
        });
    });
});
