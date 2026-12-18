import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { TrendingInput } from '@/tmdb/lists';
import { loadTrending } from '@/tmdb/lists.server';
import type { SearchPreviewInput } from '@/tmdb/search';
import { loadSearchPreview } from '@/tmdb/search.server';

import { recordingTmdbHandler, tmdbPath } from '../../../tests/msw/tmdb';
import { server } from '../../../tests/setup';
import { stubDialog, unstubDialog } from '../../../tests/unit/dialog';
import { renderAtUrl } from '../../../tests/unit/router';

import SearchDialog from './SearchDialog';

// Попап пошуку (зміна search, D9; spec «Search popup», «From the popup to the
// search page»). Фокус-пастку, Esc і `::backdrop` дає браузер — це e2e.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

vi.mock('@/tmdb/lists', async importOriginal => {
    const actual = await importOriginal<typeof import('@/tmdb/lists')>();

    return {
        ...actual,
        trendingQueryOptions: (input: TrendingInput) => ({ ...actual.trendingQueryOptions(input), queryFn: () => loadTrending(input) })
    };
});

vi.mock('@/tmdb/search', async importOriginal => {
    const actual = await importOriginal<typeof import('@/tmdb/search')>();

    return {
        ...actual,
        searchPreviewQueryOptions: (input: SearchPreviewInput) => ({
            ...actual.searchPreviewQueryOptions(input),
            queryFn: () => loadSearchPreview(input)
        })
    };
});

let requests: URL[];

beforeEach(() => {
    stubDialog();
    requests = [];
    server.use(recordingTmdbHandler(requests));
});

afterEach(() => {
    unstubDialog();
});

async function renderDialog(url = '/movies') {
    const onClose = vi.fn();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const view = await renderAtUrl(
        <QueryClientProvider client={ client }>
            <SearchDialog onClose={ onClose } />
        </QueryClientProvider>,
        url
    );

    return { ...view, onClose };
}

function type(text: string) {
    fireEvent.change(screen.getByRole('textbox'), { target: { value: text } });
}

function submit() {
    fireEvent.submit(screen.getByRole('search'));
}

function tabs() {
    return within(screen.getByRole('group', { name: 'Type' })).getAllByRole('button');
}

function searched() {
    return requests.map(tmdbPath).filter(path => path.startsWith('search/'));
}

// TMDB, де за `query` немає записів типу `empty`.
function nothingFor(query: string, empty: string[]) {
    server.use(http.get('*/search/:type', ({ request, params }) => {
        const url = new URL(request.url);

        return url.searchParams.get('query') === query && empty.includes(String(params.type))
            ? HttpResponse.json({ page: 1, results: [], total_pages: 0, total_results: 0 })
            : undefined;
    }));
}

describe('SearchDialog', () => {
    test('opens with the trends, tabs without counts and the hint', async () => {
        await renderDialog();

        expect(screen.getByRole('dialog', { name: 'Search' })).toHaveAttribute('open');
        expect(await screen.findByRole('heading', { name: 'Trending now' })).toBeInTheDocument();
        expect(tabs().map(tab => tab.textContent)).toEqual([ 'All', 'Movies', 'TV Shows', 'People' ]);
        expect(screen.getByText('Type at least 3 characters')).toBeInTheDocument();
    });

    test('typing shows the preview with the counts', async () => {
        await renderDialog();
        type('the');

        expect(await screen.findByRole('region', { name: 'Movies' })).toBeInTheDocument();
        expect(tabs().map(tab => tab.textContent)).toEqual([ 'All 30,000+', 'Movies 10,000+', 'TV Shows 10,000+', 'People 10,000+' ]);
        expect(screen.getByRole('status')).toHaveTextContent('Results for “the”');
        expect(screen.queryByText('Type at least 3 characters')).toBeNull();
    });

    test('picking a type asks for nothing', async () => {
        await renderDialog();
        type('the');
        await screen.findByRole('region', { name: 'Movies' });
        expect(searched()).toHaveLength(3);

        fireEvent.click(screen.getByRole('button', { name: /^Movies/ }));

        expect(screen.getAllByRole('region').map(region => region.getAttribute('aria-labelledby'))).toHaveLength(1);
        expect(screen.getByRole('button', { name: /^Movies/ })).toHaveAttribute('aria-pressed', 'true');
        expect(searched()).toHaveLength(3);
    });

    test('a picked type with nothing for the new query gives way to All', async () => {
        nothingFor('wire', [ 'movie' ]);
        await renderDialog();
        fireEvent.click(screen.getByRole('button', { name: 'Movies' }));
        type('wire');

        expect(await screen.findByRole('button', { name: 'Movies 0' })).toBeDisabled();
        expect(screen.getByRole('button', { name: /^All/ })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('region', { name: 'TV Shows' })).toBeInTheDocument();
    });

    test('nothing found is announced, the types are disabled', async () => {
        nothingFor('zorro', [ 'movie', 'tv', 'person' ]);
        await renderDialog();
        type('zorro');

        await waitFor(() => {
            expect(screen.getByRole('status')).toHaveTextContent('No results for “zorro”');
        });
        expect(tabs().map(tab => (tab as HTMLButtonElement).disabled)).toEqual([ false, true, true, true ]);
    });

    test('loading is announced', async () => {
        server.use(http.get('*/search/*', () => new Promise(() => {})));
        await renderDialog();
        type('the');

        await waitFor(() => {
            expect(screen.getByRole('status')).toHaveTextContent('Loading…');
        });
    });
});

describe('leaving the popup', () => {
    // Пауза ще не минула: запит — з поля, а не затриманий.
    test('Enter opens the search page with the text of the field and the type', async () => {
        const { router, onClose } = await renderDialog();

        fireEvent.click(screen.getByRole('button', { name: 'TV Shows' }));
        type(' the ');
        submit();

        await waitFor(() => {
            expect(router.state.location.href).toBe('/search?query=the&type=tv');
        });
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    test('Enter with a short text goes nowhere', async () => {
        const { router, onClose } = await renderDialog();

        type('th');
        submit();
        await act(() => Promise.resolve());

        expect(router.state.location.pathname).toBe('/movies');
        expect(onClose).not.toHaveBeenCalled();
    });

    test('a navigation to the very same address closes it too', async () => {
        const { router, onClose } = await renderDialog('/trending?type=all');

        fireEvent.click(await screen.findByRole('link', { name: 'See all' }));

        await waitFor(() => {
            expect(onClose).toHaveBeenCalledTimes(1);
        });
        expect(router.state.location.pathname).toBe('/trending');
    });

    test('after unmounting the router is not listened to', async () => {
        const { router, onClose, unmount } = await renderDialog();

        const navigated = vi.fn();

        router.subscribe('onBeforeNavigate', navigated);
        unmount();
        void router.navigate({ to: '/people' });

        await waitFor(() => {
            expect(navigated).toHaveBeenCalled();
        });
        expect(onClose).not.toHaveBeenCalled();
    });
});
