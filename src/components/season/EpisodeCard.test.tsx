import { screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import type { Locale } from '@/lib/locale';
import type { EpisodeCard as EpisodeCardData } from '@/tmdb/schemas/tv';
import { loadSeason } from '@/tmdb/tv.server';

import { renderAtUrl } from '../../../tests/unit/router';

import EpisodeCard from './EpisodeCard';

// spec «Episodes grid»; page-season-episode-modal, D10. Дані — епізоди сезону 1
// Breaking Bad з фікстур через `loadSeason` (MSW), як на сервері.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

const SEASON = '/tv-shows/1396/season/1';
const PREFIX: Record<Locale, string> = { en: '', uk: '/uk' };

async function renderCard(
    number: number,
    options: { locale?: Locale, search?: string, change?: (episode: EpisodeCardData) => EpisodeCardData } = {}
) {
    const locale = options.locale ?? 'en';
    const season = await loadSeason({ id: 1396, season: 1, locale });
    const episode = season.episodes.find(item => item.number === number);

    if (!episode) {
        throw new Error(`No episode ${ number } in the fixture`);
    }

    const card = options.change ? options.change(episode) : episode;

    await renderAtUrl(<EpisodeCard episode={ card } />, `${ PREFIX[ locale ] }${ SEASON }${ options.search ?? '' }`);

    return screen.getByRole('link');
}

function badges() {
    return [ ...document.querySelectorAll('[data-tone]') ].map(badge => badge.textContent);
}

describe('EpisodeCard', () => {
    test('opens its episode on the same page', async () => {
        const link = await renderCard(1);

        expect(link).toHaveAttribute('href', `${ SEASON }?episode=1`);
    });

    test('the accessible name starts with the title, then the meta and the badges', async () => {
        const link = await renderCard(1);

        expect(link).toHaveAccessibleName('Pilot January 20, 2008 · Standard E01 Rating 8.5 59m');
        expect(link.querySelector('img')).toHaveAttribute('alt', '');
    });

    test('the seventh episode is the finale', async () => {
        const link = await renderCard(7);

        expect(link).toHaveTextContent('March 9, 2008 · Finale');
    });

    test('in Ukrainian', async () => {
        const link = await renderCard(1, { locale: 'uk' });

        expect(link).toHaveAttribute('href', `/uk${ SEASON }?episode=1`);
        expect(link).toHaveTextContent('Пілотна серія');
        expect(badges()[ 0 ]).toBe('Е01');
    });

    test('unknown still, score, runtime, date and type — no empty badges, no zero', async () => {
        const link = await renderCard(1, {
            change: episode => ({ ...episode, stillPath: null, score: null, runtime: null, date: null, episodeType: null })
        });

        expect(link.querySelector('img')).toBeNull();
        expect(badges()).toEqual([ 'E01' ]);
        expect(link).toHaveAccessibleName('Pilot E01');
        expect(link).not.toHaveTextContent('0m');
        expect(link).not.toHaveTextContent('·');
    });

    test('the open episode is marked; the number badge turns accent', async () => {
        const link = await renderCard(2, { search: '?episode=2' });

        expect(link).toHaveAttribute('data-current', 'true');
        expect(document.querySelector('[data-tone="accent"]')).toHaveTextContent('E02');
    });

    test('another open episode — not marked', async () => {
        const link = await renderCard(1, { search: '?episode=2' });

        expect(link).not.toHaveAttribute('data-current');
        expect(document.querySelector('[data-tone="accent"]')).toBeNull();
    });
});
