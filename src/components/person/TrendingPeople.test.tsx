import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { loadTrending } from '@/tmdb/lists.server';

import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';
import { renderAtUrl } from '../../../tests/unit/router';

import TrendingPeople from './TrendingPeople';

// spec «Trending people on the person page»; page-person, D7.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

beforeEach(() => {
    stubMatchMedia();
    stubIntersectionObserver();
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('TrendingPeople', () => {
    test('tiles with departments and the link to the full list', async () => {
        const { results } = await loadTrending({ type: 'person', time: 'day', page: 1, locale: 'uk' });

        await renderAtUrl(<TrendingPeople cards={ results } />, '/uk/people/17288');

        const section = screen.getByRole('region', { name: 'У тренді сьогодні' });
        const directors = within(section).getAllByRole('link', { name: /Режисура$/ });

        expect(within(section).getAllByRole('listitem')).toHaveLength(results.length);
        expect(directors[ 0 ]).toHaveAttribute('href', '/uk/people/525');
        expect(within(section).getByRole('link', { name: 'Усі люди в тренді сьогодні' })).toHaveAttribute('href', '/uk/trending?type=person');
    });

    test('no people — nothing', async () => {
        const { container } = await renderAtUrl(<TrendingPeople cards={ [] } />, '/people/17288');

        expect(container).toBeEmptyDOMElement();
    });
});
