import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { Locale } from '@/lib/locale';
import type { Season } from '@/tmdb/schemas/tv';
import { loadSeason } from '@/tmdb/tv.server';

import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';
import { stubResizeObserver } from '../../../tests/unit/resizeObserver';
import { renderAtUrl } from '../../../tests/unit/router';

import SeasonHero from './SeasonHero';

// spec «Season hero»; page-season-episode-modal, D10. Дані — сезон 1 Breaking
// Bad з фікстур через `loadSeason` (MSW), як на сервері.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

const PREFIX: Record<Locale, string> = { en: '', uk: '/uk' };

beforeEach(() => {
    stubMatchMedia();
    stubIntersectionObserver();
    stubResizeObserver();
});

afterEach(() => {
    vi.unstubAllGlobals();
});

async function renderHero(locale: Locale, change: (season: Season) => Season = season => season) {
    const season = change(await loadSeason({ id: 1396, season: 1, locale }));

    await renderAtUrl(<SeasonHero season={ season } />, `${ PREFIX[ locale ] }/tv-shows/1396/season/${ season.seasonNumber }`);

    return season;
}

function badges() {
    return [ ...document.querySelectorAll('[data-tone]') ].map(badge => badge.textContent);
}

describe('SeasonHero', () => {
    test('crumbs, badges, h1 and the overview of season 1', async () => {
        const season = await renderHero('en');
        const crumbs = screen.getByRole('navigation', { name: 'Breadcrumb' });

        expect(within(crumbs).getAllByRole('listitem').map(item => item.textContent?.replace(/^\//, ''))).toEqual([ 'Home', 'TV Shows', 'Breaking Bad', 'Season 1' ]);
        expect(within(crumbs).getByRole('link', { name: 'TV Shows' })).toHaveAttribute('href', '/tv-shows');
        expect(within(crumbs).getByRole('link', { name: 'Breaking Bad' })).toHaveAttribute('href', '/tv-shows/1396');
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Breaking Bad: Season 1');
        expect(badges()).toEqual([ 'Season 1', expect.stringMatching(/^Rating ★?\s*8\.\d$/), 'January 20, 2008', '7 episodes' ]);
        expect(screen.getByText(season.overview!)).toHaveAttribute('data-expandable');
        expect(screen.getByText(season.overview!)).toHaveClass('line-clamp-5', 'md:line-clamp-9');
    });

    test('the show crumb keeps the language', async () => {
        await renderHero('uk');

        const crumbs = screen.getByRole('navigation');

        expect(within(crumbs).getByRole('link', { name: 'Пуститися берега' })).toHaveAttribute('href', '/uk/tv-shows/1396');
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Пуститися берега: Сезон 1');
        expect(badges()).toContain('Сезон 1');
    });

    test('season 0 is Specials', async () => {
        await renderHero('en', season => ({ ...season, seasonNumber: 0, name: '' }));

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Breaking Bad: Specials');
        expect(badges()[ 0 ]).toBe('Specials');
    });

    test('unknown score, date, overview and episodes leave no empty elements', async () => {
        await renderHero('en', season => ({ ...season, score: null, date: null, overview: null, episodes: [] }));

        expect(badges()).toEqual([ 'Season 1' ]);
        expect(document.querySelector('[data-expandable]')).toBeNull();
        expect(document.body).not.toHaveTextContent('null');
    });

    // Бекдроп і постер — декор: доступних імен у них немає.
    test('backdrop and poster are decorative', async () => {
        await renderHero('en');

        expect(screen.queryAllByRole('img')).toHaveLength(0);
        expect(document.querySelectorAll('img[alt=""]').length).toBeGreaterThanOrEqual(2);
    });
});
