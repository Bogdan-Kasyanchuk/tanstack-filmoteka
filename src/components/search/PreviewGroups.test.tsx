import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, within } from '@testing-library/react';
import { type ComponentProps } from 'react';
import { describe, expect, test, vi } from 'vitest';

import type { MediaCard, PersonCard } from '@/tmdb/schemas/cards';
import type { SearchPreview } from '@/tmdb/search';

import { renderAtUrl } from '../../../tests/unit/router';

import PreviewGroups from './PreviewGroups';

// spec «Search preview in the popup», «Popup without results or with a failure»; D10.

function titles(media: 'movie' | 'tv', count: number): MediaCard[] {
    return Array.from({ length: count }, (_, index) => ({
        key: `${ media }-${ index + 1 }`,
        media,
        id: index + 1,
        title: `The ${ media } ${ index + 1 }`,
        posterPath: null,
        date: '2026-01-01',
        score: 7,
        voteCount: 10,
        adult: false
    }) as MediaCard);
}

const PERSON: PersonCard = { key: 'person-1', media: 'person', id: 1, name: 'Theo James', profilePath: null, department: 'Acting', adult: false };

function preview(movie: number, tv: number, person: number): SearchPreview {
    const count = (total: number) => ({ total, capped: false });

    return {
        groups: { movie: titles('movie', Math.min(movie, 5)), tv: titles('tv', Math.min(tv, 5)), person: person ? [ PERSON ] : [] },
        counts: { movie: count(movie), tv: count(tv), person: count(person), all: count(movie + tv + person) }
    };
}

function renderGroups(props: Partial<ComponentProps<typeof PreviewGroups>>) {
    // Лише для «Trending instead» під «No results»; його дані — TrendingNow.test.tsx.
    const client = new QueryClient({ defaultOptions: { queries: { enabled: false } } });

    return renderAtUrl(
        <QueryClientProvider client={ client }>
            <PreviewGroups
                query="the"
                type="multi"
                data={ undefined }
                updating={ false }
                failed={ false }
                onRetry={ vi.fn() }
                { ...props }
            />
        </QueryClientProvider>,
        '/movies'
    );
}

function groups() {
    return screen.getAllByRole('region').map(region => [
        within(region).getByRole('heading').textContent,
        within(region).getAllByRole('link').length
    ]);
}

describe('PreviewGroups', () => {
    test('All: up to three of every type, no empty groups, the match is marked', async () => {
        await renderGroups({ data: preview(250, 2, 0) });

        expect(groups()).toEqual([ [ 'Movies', 3 ], [ 'TV Shows', 2 ] ]);
        expect(document.querySelector('mark')).toHaveTextContent(/^The$/);
        expect(screen.getByRole('link', { name: 'See all results for “the”' })).toHaveAttribute('href', '/search?query=the&type=multi');
    });

    test('one type: up to five, and "See all results" keeps the type', async () => {
        await renderGroups({ data: preview(250, 40, 1), type: 'movie' });

        expect(groups()).toEqual([ [ 'Movies', 5 ] ]);
        expect(screen.getByRole('link', { name: 'See all results for “the”' })).toHaveAttribute('href', '/search?query=the&type=movie');
    });

    test('the first preview is loading — a skeleton, no link', async () => {
        await renderGroups({});

        expect(screen.getByTestId('search-rows-skeleton')).toBeInTheDocument();
        expect(screen.queryByRole('link')).toBeNull();
    });

    test('the next preview is loading — the old one is busy', async () => {
        await renderGroups({ data: preview(1, 0, 0), updating: true });

        expect(screen.getByRole('region', { name: 'Movies' }).parentElement).toHaveAttribute('aria-busy', 'true');
    });

    test('nothing found: the query and the advice, no "See all results"', async () => {
        await renderGroups({ data: preview(0, 0, 0), query: 'zorro' });

        expect(screen.getByRole('heading', { name: 'No results for “zorro”' })).toBeInTheDocument();
        expect(screen.getByText('Check the spelling or try another title, show or person.')).toBeInTheDocument();
        expect(screen.queryByRole('link')).toBeNull();
    });

    test('a failure with "Try again"', async () => {
        const onRetry = vi.fn();

        await renderGroups({ failed: true, onRetry });

        expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load data. Check your connection and try again.');
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
        expect(onRetry).toHaveBeenCalledTimes(1);
    });
});
