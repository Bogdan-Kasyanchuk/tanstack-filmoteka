import { screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { loadSeason } from '@/tmdb/tv.server';

import { renderAtUrl } from '../../../tests/unit/router';

import EpisodeGrid from './EpisodeGrid';

// spec «Episodes grid»; page-season-episode-modal, D10.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

describe('EpisodeGrid', () => {
    test('a titled list of seven cards in order; the first row loads first', async () => {
        const season = await loadSeason({ id: 1396, season: 1, locale: 'en' });

        await renderAtUrl(<EpisodeGrid episodes={ season.episodes } />, '/tv-shows/1396/season/1');

        const section = screen.getByRole('region', { name: 'Episodes' });
        const items = within(section).getAllByRole('listitem');

        expect(within(section).getByRole('heading', { level: 2, name: 'Episodes' })).toBeInTheDocument();
        expect(items).toHaveLength(7);
        expect(within(items[ 0 ]!).getByRole('link')).toHaveAccessibleName(/^Pilot /);
        expect(within(items[ 6 ]!).getByRole('link')).toHaveTextContent('Finale');

        const priorities = items.map(item => item.querySelector('img')?.getAttribute('fetchpriority') ?? null);

        expect(priorities).toEqual([ 'high', 'high', 'high', 'high', null, null, null ]);
    });
});
