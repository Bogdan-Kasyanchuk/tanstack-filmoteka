import type { InfiniteData } from '@tanstack/react-query';
import { describe, expect, test, vi } from 'vitest';

import { loadReviews } from '@/tmdb/media.server';
import type { Page } from '@/tmdb/schemas/cards';
import type { Review } from '@/tmdb/schemas/reviews';

import { visibleReviews } from './visibleReviews';

vi.mock('@/tmdb/cache.server', () => {
    return { cacheFor: vi.fn() };
});

const fightClub = () => loadReviews({ media: 'movie', id: 550, page: 1 });

function infinite(...pages: Page<Review>[]): InfiniteData<Page<Review>> {
    return { pages, pageParams: pages.map(page => page.page) };
}

describe('visibleReviews', () => {
    test('all the reviews of every page, in order', async () => {
        const first = await fightClub();
        const second = { ...first, page: 2, results: first.results.slice(0, 2).map(review => ({ ...review, key: `${ review.key }-2` })) };

        expect(visibleReviews(infinite(first, second)).map(review => review.key)).toEqual([
            ...first.results.map(review => review.key),
            ...second.results.map(review => review.key)
        ]);
    });

    // Баг 5.2: TMDB віддає й відгуки без тексту — їх не показуємо.
    test('a review with blank text is left out', async () => {
        const first = await fightClub();
        const [ blank, ...rest ] = first.results;

        expect(visibleReviews(infinite({ ...first, results: [ { ...blank!, content: ' \n ' }, ...rest ] }))).toEqual(rest);
    });

    test('no data — no reviews', () => {
        expect(visibleReviews(undefined)).toEqual([]);
    });
});
