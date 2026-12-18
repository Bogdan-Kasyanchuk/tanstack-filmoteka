import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import type { ReactNode } from 'react';
import { describe, expect, test, vi } from 'vitest';

import type { TrendingInput } from '@/tmdb/lists';
import { loadTrending } from '@/tmdb/lists.server';
import type { SearchType } from '@/tmdb/search';

import { server } from '../../../tests/setup';
import { renderAtUrl } from '../../../tests/unit/router';

import TrendingInstead from './TrendingInstead';
import TrendingNow from './TrendingNow';

// spec «Trending in the popup», «Popup without results or with a failure»; D10.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

// Server fn без плагіна Start не працює: дані — тим самим `loadTrending`.
vi.mock('@/tmdb/lists', async importOriginal => {
    const actual = await importOriginal<typeof import('@/tmdb/lists')>();

    return {
        ...actual,
        trendingQueryOptions: (input: TrendingInput) => ({
            ...actual.trendingQueryOptions(input),
            queryFn: () => loadTrending(input)
        })
    };
});

async function renderPopupPart(ui: ReactNode, url: string) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    await renderAtUrl(<QueryClientProvider client={ client }>{ ui }</QueryClientProvider>, url);

    return client;
}

function renderTrending(type: SearchType, url = '/movies') {
    return renderPopupPart(<TrendingNow type={ type } />, url);
}

describe('TrendingNow', () => {
    test('four titles of the day and "See all"; the cache entry is the one of /trending', async () => {
        const client = await renderTrending('multi');

        expect(await screen.findAllByRole('listitem')).toHaveLength(4);
        expect(screen.getByRole('heading', { name: 'Trending now' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'See all' })).toHaveAttribute('href', '/trending?type=all');
        expect(client.getQueryCache().getAll().map(query => query.queryKey)).toEqual([
            [ 'tmdb', 'trending', { time: 'day', type: 'all', page: 1, locale: 'en' } ]
        ]);
    });

    test('people only, in Ukrainian', async () => {
        await renderTrending('person', '/uk/movies');

        const rows = await screen.findAllByRole('listitem');

        expect(rows.map(row => row.querySelector('a')?.getAttribute('href'))).toEqual(
            Array.from({ length: 4 }, () => expect.stringMatching(/^\/uk\/people\/\d+$/))
        );
        expect(screen.getByRole('link', { name: 'Показати всі' })).toHaveAttribute('href', '/uk/trending?type=person');
    });

    test('a failure, then "Try again"', async () => {
        server.use(http.get('*/trending/*', () => HttpResponse.json({}, { status: 500 })));
        await renderTrending('multi');

        expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load data. Check your connection and try again.');

        server.resetHandlers();
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

        expect(await screen.findAllByRole('listitem')).toHaveLength(4);
        expect(screen.queryByRole('alert')).toBeNull();
    });
});

// Під «No results for …» — лише підказка, тож без скелетона й помилки.
describe('TrendingInstead', () => {
    test('four links named by their titles, from the same cache entry', async () => {
        const client = await renderPopupPart(<TrendingInstead />, '/uk/movies');
        const region = await screen.findByRole('region', { name: 'Натомість у трендах' });
        const links = within(region).getAllByRole('link');

        expect(links).toHaveLength(4);

        for (const link of links) {
            expect(link).toHaveAttribute('href', expect.stringMatching(/^\/uk\/(movies|tv-shows|people)\/\d+$/));
            expect(link).toHaveAccessibleName(link.textContent ?? '');
            expect(link).not.toHaveTextContent(/^$/);
        }

        expect(client.getQueryCache().getAll().map(query => query.queryKey)).toEqual([
            [ 'tmdb', 'trending', { time: 'day', type: 'all', page: 1, locale: 'uk' } ]
        ]);
    });

    test('a failure shows nothing', async () => {
        server.use(http.get('*/trending/*', () => HttpResponse.json({}, { status: 500 })));

        const client = await renderPopupPart(<TrendingInstead />, '/movies');

        await waitFor(() => {
            expect(client.getQueryCache().getAll()[ 0 ]?.state.status).toBe('error');
        });
        expect(screen.queryByRole('region')).toBeNull();
        expect(screen.queryByRole('alert')).toBeNull();
    });
});
