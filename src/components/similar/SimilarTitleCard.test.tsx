import { screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import type { Locale } from '@/lib/locale';
import { loadMediaDetails } from '@/tmdb/media.server';
import type { Media } from '@/tmdb/schemas/cards';
import type { MediaDetails } from '@/tmdb/schemas/media';

import { renderAtUrl } from '../../../tests/unit/router';

import SimilarTitleCard from './SimilarTitleCard';

// spec «Similar page content» — картка поточного тайтлу; page-similar, D6.
// Деталі — з фікстур через `loadMediaDetails` (MSW), як на сервері.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

const PREFIX: Record<Locale, string> = { en: '', uk: '/uk' };
const SECTION: Record<Media, string> = { movie: 'movies', tv: 'tv-shows' };

async function renderCard(media: Media, id: number, locale: Locale, patch?: (details: MediaDetails) => MediaDetails) {
    const details = await loadMediaDetails({ media, id, locale });

    await renderAtUrl(<SimilarTitleCard details={ patch ? patch(details) : details } />, `${ PREFIX[ locale ] }/${ SECTION[ media ] }/${ id }/similar`);

    return details;
}

describe('SimilarTitleCard', () => {
    test('the whole card is one link back to the movie', async () => {
        await renderCard('movie', 550, 'en');

        const link = screen.getByRole('link');

        expect(link).toHaveAttribute('href', '/movies/550');
        expect(link).toHaveAccessibleName(expect.stringContaining('Fight Club'));
        expect(link).toHaveTextContent('Movie');
        expect(link).toHaveTextContent('1999');
        expect(link).toHaveTextContent('Rating');
        expect(link).toHaveTextContent('Drama');
        expect(link).toHaveTextContent('Back to movie');
    });

    test('on /uk/tv-shows/1396/similar it leads to /uk/tv-shows/1396 and says «До телешоу»', async () => {
        await renderCard('tv', 1396, 'uk');

        const link = screen.getByRole('link');

        expect(link).toHaveAttribute('href', '/uk/tv-shows/1396');
        expect(link).toHaveTextContent('Пуститися берега');
        expect(link).toHaveTextContent('До телешоу');
    });

    test('a TV show says «Back to show»', async () => {
        await renderCard('tv', 1396, 'en');

        expect(screen.getByRole('link')).toHaveTextContent('Back to show');
        expect(screen.getByRole('link')).not.toHaveTextContent('Back to movie');
    });

    test('the genres are joined with « • »', async () => {
        const details = await renderCard('movie', 550, 'en');

        expect(screen.getByText(details.genres.join(' • '))).toBeInTheDocument();
    });

    test('18+ only for adult titles', async () => {
        await renderCard('movie', 550, 'en');

        expect(screen.queryByText('18+')).not.toBeInTheDocument();
    });

    test('adult title gets the 18+ badge', async () => {
        await renderCard('movie', 550, 'en', details => ({ ...details, adult: true }));

        expect(screen.getByText('18+')).toHaveAttribute('data-tone', 'adult');
    });

    // Невідомого не показуємо: лише бейдж типу, без рядка жанрів.
    test('no year, score or genres — no empty badges and no genre line', async () => {
        await renderCard('movie', 550, 'en', details => ({ ...details, date: null, score: null, genres: [] }));

        const link = screen.getByRole('link');
        const badges = link.querySelectorAll('[data-tone]');

        expect([ ...badges ].map(badge => badge.textContent)).toEqual([ 'Movie' ]);
        expect(link).not.toHaveTextContent('•');
        expect(link).not.toHaveTextContent('Rating');
    });

    // Фон і постер декоративні: ім'я картки — її текст.
    test('backdrop and poster images have alt=""', async () => {
        await renderCard('movie', 550, 'en');

        const images = screen.getByRole('link').querySelectorAll('img');

        expect(images).toHaveLength(2);
        images.forEach(image => {
            expect(image).toHaveAttribute('alt', '');
        });
        // `src` — запасний варіант; ширину браузер бере зі srcset за `sizes`.
        expect(images[ 0 ]).toHaveAttribute('sizes', '300px');
        expect(images[ 0 ]?.getAttribute('srcset')).toContain('/w300/');
    });

    test('no backdrop and no poster — no <img> at all', async () => {
        await renderCard('movie', 550, 'en', details => ({ ...details, backdropPath: null, posterPath: null }));

        expect(screen.getByRole('link').querySelector('img')).toBeNull();
    });
});
