import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { type Card, card, pageOf } from '@/tmdb/schemas/cards';

import { readFixture } from '../../../tests/fixtures/tmdb/lookup';
import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';
import { renderAtUrl } from '../../../tests/unit/router';

import TrendingRows from './TrendingRows';

// spec home-page «Home page content»: ряди трендів і «Show all»; баг 3.1 —
// ключ картки з типом.

type Raw = { results: Record<string, unknown>[] };

function trending(file: string, extra: Record<string, unknown>[] = []): Card[] {
    const raw = readFixture(file) as Raw;

    raw.results.push(...extra);

    return pageOf(card).parse(raw).results;
}

const person = {
    media_type: 'person',
    id: 4242,
    name: 'Hoyeon',
    original_name: 'Hoyeon',
    profile_path: null,
    known_for_department: 'Acting'
};

beforeEach(() => {
    stubMatchMedia();
    stubIntersectionObserver();
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

function rowOf(name: string) {
    return screen.getByRole('region', { name });
}

describe('TrendingRows', () => {
    test('three rows, each with its "Show all" link', async () => {
        await renderAtUrl(<TrendingRows
            today={ trending('trending-all-day.en.json') }
            people={ trending('trending-person-day.en.json') }
            week={ trending('trending-all-week.en.json') }
        />, '/');

        expect(screen.getAllByRole('heading', { level: 2 }).map(heading => heading.textContent))
            .toEqual([ 'Trending today', 'Trending people', 'Trending this week' ]);
        expect(within(rowOf('Trending today')).getByRole('link', { name: 'Show all trending today' })).toHaveAttribute('href', '/trending');
        expect(within(rowOf('Trending people')).getByRole('link', { name: 'Show all trending people' }))
            .toHaveAttribute('href', '/trending?type=person');
        expect(within(rowOf('Trending this week')).getByRole('link', { name: 'Show all trending this week' }))
            .toHaveAttribute('href', '/trending?time=week');
    });

    test('"Show all" keeps the language', async () => {
        await renderAtUrl(<TrendingRows
            today={ trending('trending-all-day.uk.json') }
            people={ trending('trending-person-day.uk.json') }
            week={ trending('trending-all-week.uk.json') }
        />, '/uk');

        expect(screen.getByRole('link', { name: 'Показати все, що у тренді цього тижня' })).toHaveAttribute('href', '/uk/trending?time=week');
    });

    // «People are only in their row».
    test('a person among the trends is only in the people row', async () => {
        await renderAtUrl(<TrendingRows
            today={ trending('trending-all-day.en.json', [ person ]) }
            people={ trending('trending-person-day.en.json', [ person ]) }
            week={ trending('trending-all-week.en.json', [ person ]) }
        />, '/');

        expect(within(rowOf('Trending today')).queryByText('Hoyeon')).not.toBeInTheDocument();
        expect(within(rowOf('Trending this week')).queryByText('Hoyeon')).not.toBeInTheDocument();

        const tile = within(rowOf('Trending people')).getByRole('link', { name: /Hoyeon/ });

        expect(tile).toHaveAttribute('href', '/people/4242');
        expect(tile).toHaveTextContent('Acting');
    });

    // Баг 3.1: у старій головній `key={item.id}` склеював фільм і серіал.
    test('a movie and a TV show with the same id are two cards without a key warning', async () => {
        const error = vi.spyOn(console, 'error');
        const twins = [
            { media_type: 'movie', id: 777, title: 'Twin movie', poster_path: null, release_date: '', vote_average: 0, adult: false },
            { media_type: 'tv', id: 777, name: 'Twin show', poster_path: null, first_air_date: '', vote_average: 0, adult: false }
        ];

        await renderAtUrl(<TrendingRows
            today={ trending('trending-all-day.en.json', twins) }
            people={ [] }
            week={ [] }
        />, '/');

        const today = rowOf('Trending today');

        expect(within(today).getByRole('link', { name: /Twin movie/ })).toHaveAttribute('href', '/movies/777');
        expect(within(today).getByRole('link', { name: /Twin show/ })).toHaveAttribute('href', '/tv-shows/777');
        expect(error.mock.calls.flat().join(' ')).not.toMatch(/same key/);
    });

    test('an empty row is not shown', async () => {
        await renderAtUrl(<TrendingRows
            today={ trending('trending-all-day.en.json') }
            people={ [] }
            week={ trending('trending-all-day.en.json', [ person ]).filter(item => item.media === 'person') }
        />, '/');

        expect(screen.getAllByRole('heading', { level: 2 }).map(heading => heading.textContent)).toEqual([ 'Trending today' ]);
        expect(screen.queryByRole('link', { name: 'Show all trending people' })).not.toBeInTheDocument();
    });
});
