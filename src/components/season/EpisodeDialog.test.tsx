import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { Season } from '@/tmdb/schemas/tv';
import { loadEpisode, loadSeason } from '@/tmdb/tv.server';

import { stubDialog, unstubDialog } from '../../../tests/unit/dialog';
import { stubResizeObserver } from '../../../tests/unit/resizeObserver';
import { renderAtUrl } from '../../../tests/unit/router';

import EpisodeDialog from './EpisodeDialog';
import { seasonQueries } from './seasonQueries';
import { useEpisodeNavigation } from './useEpisodeNavigation';

// spec «Episode modal navigation», «Episode modal content»; page-season-episode-modal, D4.
// Сезон 1 і епізоди 1–2 Breaking Bad з фікстур (MSW) лежать у кеші під
// ключами `seasonQueries`, як після `loader`. Обгортка читає `?episode` з
// адреси, як `SeasonPage`, тож крок стрілкою перемальовує модалку.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

const SEASON = '/tv-shows/1396/season/1';

beforeEach(() => {
    stubDialog();
    stubResizeObserver();
});

afterEach(() => {
    unstubDialog();
    vi.unstubAllGlobals();
});

function Page(props: { season: Season }) {
    const navigation = useEpisodeNavigation();

    return navigation.episode === undefined ? null : (
        <EpisodeDialog
            season={ props.season }
            episode={ navigation.episode }
        />
    );
}

async function renderDialog(episode: number, change: (season: Season) => Season = season => season) {
    const url = `${ SEASON }?episode=${ episode }`;

    // `seasonQueries` бере мову з адреси — як сторінка.
    window.history.replaceState(null, '', url);

    const season = change(await loadSeason({ id: 1396, season: 1, locale: 'en' }));
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    queryClient.setQueryData(seasonQueries(1396, 1).season.queryKey, season);

    for (const number of [ 1, 2 ]) {
        queryClient.setQueryData(
            seasonQueries(1396, 1, number).episode!.queryKey,
            await loadEpisode({ id: 1396, season: 1, episode: number, locale: 'en' })
        );
    }

    return renderAtUrl(
        <QueryClientProvider client={ queryClient }>
            <Page season={ season } />
        </QueryClientProvider>,
        url
    );
}

function arrow(name: 'Previous episode' | 'Next episode') {
    return screen.queryByRole('link', { name }) ?? screen.getByRole('button', { name });
}

describe('EpisodeDialog', () => {
    test('Pilot: named by its title, first of seven, Previous disabled', async () => {
        await renderDialog(1);

        const dialog = screen.getByRole('dialog', { name: 'Pilot' });

        expect(within(dialog).getByRole('heading', { level: 2, name: 'Pilot' })).toBeInTheDocument();
        expect(dialog).toHaveTextContent('1 / 7');
        expect(dialog).toHaveTextContent('Breaking Bad · Season 1');
        expect(arrow('Previous episode')).toBeDisabled();
        expect(arrow('Next episode')).toHaveAttribute('href', `${ SEASON }?episode=2`);
    });

    test('badges: number, rating, date, runtime, votes', async () => {
        await renderDialog(1);

        const badges = [ ...screen.getByRole('dialog').querySelectorAll('[data-tone]') ].map(badge => badge.textContent);

        expect(badges).toEqual([ 'E01', 'Rating 8.5', 'January 20, 2008', '59m', '588 votes' ]);
    });

    test('Overview is the first tab', async () => {
        await renderDialog(1);

        expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
    });

    test('the last episode — Next disabled', async () => {
        await renderDialog(2, season => ({ ...season, episodes: season.episodes.slice(0, 2) }));

        expect(screen.getByRole('dialog')).toHaveTextContent('2 / 2');
        expect(arrow('Next episode')).toBeDisabled();
        expect(arrow('Previous episode')).toHaveAttribute('href', `${ SEASON }?episode=1`);
    });

    test('Next steps to episode 2 and keeps the chosen tab', async () => {
        await renderDialog(1);

        fireEvent.click(screen.getByRole('tab', { name: /^Cast & crew/ }));
        fireEvent.click(arrow('Next episode'));

        await waitFor(() => {
            expect(screen.getByRole('dialog')).toHaveAccessibleName('Cat\'s in the Bag...');
        });

        expect(screen.getByRole('dialog')).toHaveTextContent('2 / 7');
        expect(screen.getByRole('tab', { name: /^Cast & crew/ })).toHaveAttribute('aria-selected', 'true');
        expect(arrow('Previous episode')).not.toBeDisabled();
    });

    test('focus on the arrow that became disabled moves to the opposite one', async () => {
        await renderDialog(1, season => ({ ...season, episodes: season.episodes.slice(0, 2) }));

        const next = arrow('Next episode');

        next.focus();
        fireEvent.click(next);

        await waitFor(() => {
            expect(arrow('Next episode')).toBeDisabled();
        });

        expect(arrow('Previous episode')).toHaveFocus();
    });

    test('Close removes the episode from a direct address', async () => {
        const { router } = await renderDialog(2);

        fireEvent.click(screen.getByRole('button', { name: 'Close' }));

        await waitFor(() => {
            expect(router.history.location.href).toBe(SEASON);
        });

        expect(screen.queryByRole('dialog')).toBeNull();
    });
});
