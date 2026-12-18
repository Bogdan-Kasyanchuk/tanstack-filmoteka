import { screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { card, pageOf } from '@/tmdb/schemas/cards';

import { readFixture } from '../../../tests/fixtures/tmdb/lookup';
import { renderAtUrl } from '../../../tests/unit/router';

import SearchPrompt from './SearchPrompt';
import SearchResults from './SearchResults';
import SearchStatus from './SearchStatus';

// Стани сторінки пошуку (зміна search, D3, D11; spec «Search page content»,
// «Search page without a query», «Nothing found»).

const EMPTY = { page: 1, totalPages: 0, totalResults: 0, results: [] };

describe('SearchPrompt', () => {
    test('an invitation, not an empty result', async () => {
        await renderAtUrl(<SearchPrompt />, '/search');

        expect(screen.getByRole('heading', { level: 2, name: 'Start your search' })).toBeInTheDocument();
        expect(screen.getByText('Enter a movie, TV show or person. At least 3 characters.')).toBeInTheDocument();
        expect(screen.queryByText('Nothing found')).toBeNull();
        expect(screen.queryByRole('link')).toBeNull();
    });
});

describe('SearchResults', () => {
    test('the heading with the query, a card for every record, pagination', async () => {
        const data = pageOf(card).parse(readFixture('search-multi.en.json'));

        await renderAtUrl(
            <SearchResults
                query="the"
                page={ 1 }
                data={ data }
            />,
            '/search?query=the'
        );

        expect(screen.getByRole('heading', { level: 2, name: 'Results for “the”' })).toBeInTheDocument();
        expect(within(screen.getByTestId('search-results')).getAllByRole('link')).toHaveLength(data.results.length);
        expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
        expect(screen.queryByText('Nothing found')).toBeNull();
    });

    test('nothing found: the advice and "Clear search" that keeps the filters', async () => {
        await renderAtUrl(
            <SearchResults
                query="xyzq"
                page={ 1 }
                data={ EMPTY }
            />,
            '/search?query=xyzq&type=movie&adult=true'
        );

        expect(screen.getByRole('heading', { name: 'Results for “xyzq”' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Nothing found' })).toBeInTheDocument();
        expect(screen.getByText('Check the spelling or try another title, person or keyword.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Clear search' })).toHaveAttribute('href', '/search?type=movie&adult=true');
        expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull();
    });
});

describe('SearchStatus', () => {
    const SEARCH = { query: 'the', type: 'multi', adult: false, page: 1 } as const;

    // Регіон лишається в документі, змінюється його текст — інакше
    // допоміжна технологія зміни не помітить.
    test('announces what is shown; every change of the results changes the text', async () => {
        const texts: (string | null)[] = [];

        for (const search of [ SEARCH, { ...SEARCH, type: 'movie', page: 2 }, { ...SEARCH, adult: true } ] as const) {
            const { unmount } = await renderAtUrl(
                <SearchStatus
                    search={ search }
                    empty={ false }
                />,
                '/search'
            );

            texts.push(screen.getByRole('status').textContent);
            unmount();
        }

        expect(texts).toEqual([ 'Results for “the”', 'Results for “the”: Movies, page 2', 'Results for “the”: Adult' ]);
    });

    test('nothing found', async () => {
        await renderAtUrl(
            <SearchStatus
                search={ SEARCH }
                empty
            />,
            '/search'
        );

        expect(screen.getByRole('status')).toHaveTextContent('Results for “the”. Nothing found');
    });

    test('silent without results', async () => {
        await renderAtUrl(
            <SearchStatus
                search={ null }
                empty={ false }
            />,
            '/search'
        );

        expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });
});
