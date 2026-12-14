import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { card, pageOf } from '@/tmdb/schemas/cards';

import { readFixture } from '../../../tests/fixtures/tmdb/lookup';
import { renderAtUrl } from '../../../tests/unit/router';

import TrendingPage from './TrendingPage';

// Змішаний список трендів (page-lists, D8, D9; баг 3.1; spec list-pages
// «Mixed trending cards»): фільм і серіал з однаковим числовим id — дві
// різні картки, ключ — `${ media }-${ id }`.

type RawItem = { id: number, media_type: string };
type Raw = { results: RawItem[] } & Record<string, unknown>;

// Копія trending-all-day, де серіал отримав id фільму, плюс одна людина.
function mixedTrending() {
    const day = structuredClone(readFixture('trending-all-day.en.json') as Raw);
    const people = readFixture('trending-person-day.en.json') as Raw;

    const movie = day.results.find(item => item.media_type === 'movie')!;
    const tv = day.results.find(item => item.media_type === 'tv')!;
    const person = { ...people.results[ 0 ]!, media_type: 'person' };

    return pageOf(card).parse({ ...day, results: [ movie, { ...tv, id: movie.id }, person ] });
}

describe('TrendingPage', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    test('a movie and a TV show with the same id are two cards, each with its own link', async () => {
        const errors = vi.spyOn(console, 'error');
        const data = mixedTrending();
        const [ movie, tv, person ] = data.results;

        expect(movie!.id).toBe(tv!.id);

        await renderAtUrl(
            <TrendingPage
                time="day"
                type="all"
                page={ 1 }
                data={ data }
            />,
            '/trending'
        );

        const cards = within(screen.getByTestId('trending-list')).getAllByRole('listitem');

        expect(cards).toHaveLength(3);
        expect(within(cards[ 0 ]!).getByRole('link')).toHaveAttribute('href', `/movies/${ movie!.id }`);
        expect(within(cards[ 1 ]!).getByRole('link')).toHaveAttribute('href', `/tv-shows/${ tv!.id }`);
        expect(within(cards[ 2 ]!).getByRole('link')).toHaveAttribute('href', `/people/${ person!.id }`);
        expect(errors.mock.calls.flat().join(' ')).not.toMatch(/same key/i);
    });

    test('heading and both filter groups', async () => {
        await renderAtUrl(
            <TrendingPage
                time="week"
                type="person"
                page={ 1 }
                data={ mixedTrending() }
            />,
            '/trending?time=week&type=person'
        );

        expect(screen.getByRole('heading', { level: 1, name: 'Trending' })).toBeInTheDocument();
        expect(screen.getByText(/^Trending this week movies/)).toBeInTheDocument();
        expect(within(screen.getByRole('group', { name: 'Period' })).getByRole('link', { name: 'This week' }))
            .toHaveAttribute('aria-current', 'page');
        expect(within(screen.getByRole('group', { name: 'Type' })).getByRole('link', { name: 'People' }))
            .toHaveAttribute('aria-current', 'page');
    });
});
