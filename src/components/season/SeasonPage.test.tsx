import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { loadEpisode, loadSeason } from '@/tmdb/tv.server';

import { stubDialog, unstubDialog } from '../../../tests/unit/dialog';
import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';
import { stubResizeObserver } from '../../../tests/unit/resizeObserver';
import { renderAtUrl } from '../../../tests/unit/router';

import SeasonPage from './SeasonPage';
import { seasonQueries } from './seasonQueries';

// spec «Season hero», «Episodes grid», «Episode modal address»; page-season-episode-modal, D10.
// Дані — у кеші під ключами `seasonQueries`, як після `loader`.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

const SEASON = '/tv-shows/1396/season/1';

beforeEach(() => {
    stubDialog();
    stubMatchMedia();
    stubIntersectionObserver();
    stubResizeObserver();
});

afterEach(() => {
    unstubDialog();
    vi.unstubAllGlobals();
});

async function renderPage(episode?: number) {
    const url = episode === undefined ? SEASON : `${ SEASON }?episode=${ episode }`;

    window.history.replaceState(null, '', url);

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const queries = seasonQueries(1396, 1, episode);

    queryClient.setQueryData(queries.season.queryKey, await loadSeason({ id: 1396, season: 1, locale: 'en' }));

    if (queries.episode && episode !== undefined) {
        queryClient.setQueryData(queries.episode.queryKey, await loadEpisode({ id: 1396, season: 1, episode, locale: 'en' }));
    }

    await renderAtUrl(
        <QueryClientProvider client={ queryClient }>
            <SeasonPage
                id={ 1396 }
                season={ 1 }
                episode={ episode }
            />
        </QueryClientProvider>,
        url
    );
}

describe('SeasonPage', () => {
    test('hero and seven episode cards; no dialog without an episode', async () => {
        await renderPage();

        expect(screen.getByRole('heading', { level: 1, name: 'Breaking Bad: Season 1' })).toBeInTheDocument();
        expect(within(screen.getByRole('region', { name: 'Episodes' })).getAllByRole('link')).toHaveLength(7);
        expect(document.querySelector('dialog')).toBeNull();
    });

    test('with an episode — its dialog is open and its card is current', async () => {
        await renderPage(1);

        expect(screen.getByRole('dialog', { name: 'Pilot' })).toBeInTheDocument();

        const cards = within(screen.getByRole('region', { name: 'Episodes' })).getAllByRole('link');

        expect(cards[ 0 ]).toHaveAttribute('data-current', 'true');
        expect(cards.filter(card => card.hasAttribute('data-current'))).toHaveLength(1);
    });
});
