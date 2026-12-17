import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import type { Locale } from '@/lib/locale';
import { loadMediaDetails, loadSimilar } from '@/tmdb/media.server';
import type { Media } from '@/tmdb/schemas/cards';

import { renderAtUrl } from '../../../tests/unit/router';

import SimilarPage from './SimilarPage';
import { similarQueries } from './similarQueries';

// spec «Similar page content»; page-similar, D1, D7. Дані — з фікстур через ті
// самі `load*`, що й на сервері (MSW), покладені в кеш під ключами
// `similarQueries`, як це робить `loader`: сторінка не чекає запитів.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

const PREFIX: Record<Locale, string> = { en: '', uk: '/uk' };
const SECTION: Record<Media, string> = { movie: 'movies', tv: 'tv-shows' };

async function renderPage(media: Media, id: number, page: number, locale: Locale) {
    const url = `${ PREFIX[ locale ] }/${ SECTION[ media ] }/${ id }/similar${ page > 1 ? `?page=${ page }` : '' }`;
    // `similarQueries` бере мову з адреси — як сторінка.
    window.history.replaceState(null, '', url);

    const queries = similarQueries(media, id, page);
    const [ details, similar ] = await Promise.all([
        loadMediaDetails({ media, id, locale }),
        loadSimilar({ media, id, page, locale })
    ]);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    queryClient.setQueryData(queries.details.queryKey, details);
    queryClient.setQueryData(queries.similar.queryKey, similar);

    await renderAtUrl(
        <QueryClientProvider client={ queryClient }>
            <SimilarPage
                media={ media }
                id={ id }
                page={ page }
            />
        </QueryClientProvider>,
        url
    );

    return { details, similar };
}

function crumbs() {
    return within(screen.getByRole('navigation', { name: 'Breadcrumb' }));
}

describe('SimilarPage — movie 550', () => {
    test('breadcrumbs, the title card, then h1, then the grid', async () => {
        await renderPage('movie', 550, 1, 'en');

        const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
        const card = screen.getByRole('link', { name: /Back to movie/ });
        const h1 = screen.getByRole('heading', { level: 1 });
        const grid = screen.getByTestId('similar-list');
        const follows = (a: Element, b: Element) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

        expect(h1).toHaveTextContent('Similar movies');
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
        expect(follows(nav, card)).toBe(true);
        expect(follows(card, h1)).toBe(true);
        expect(follows(h1, grid)).toBe(true);
    });

    test('breadcrumbs: Home / Movies / Fight Club / Similar', async () => {
        await renderPage('movie', 550, 1, 'en');

        expect(crumbs().getAllByRole('link').map(link => [ link.textContent, link.getAttribute('href') ])).toEqual([
            [ 'Home', '/' ],
            [ 'Movies', '/movies' ],
            [ 'Fight Club', '/movies/550' ]
        ]);
        expect(crumbs().getByText('Similar')).toHaveAttribute('aria-current', 'page');
    });

    test('20 movie cards keyed by `${media}-${id}`', async () => {
        const { similar } = await renderPage('movie', 550, 1, 'en');

        const items = within(screen.getByTestId('similar-list')).getAllByRole('listitem');

        expect(items).toHaveLength(20);
        expect(similar.results.map(card => card.key)).toEqual(similar.results.map(card => `movie-${ card.id }`));
        expect(new Set(similar.results.map(card => card.key)).size).toBe(20);
        items.forEach(item => {
            expect(within(item).getByRole('link').getAttribute('href')).toMatch(/^\/movies\/\d+$/);
        });
    });

    test('pagination keeps the address: page 1 without `page`', async () => {
        await renderPage('movie', 550, 2, 'en');

        // Номери є двома наборами (mobile і desktop) — перевіряємо обидва.
        const pagination = within(screen.getByRole('navigation', { name: 'Pagination' }));
        const hrefs = (name: string) => pagination.getAllByRole('link', { name }).map(link => link.getAttribute('href'));

        expect(new Set(hrefs('1'))).toEqual(new Set([ '/movies/550/similar' ]));
        expect(new Set(hrefs('3'))).toEqual(new Set([ '/movies/550/similar?page=3' ]));
    });
});

describe('SimilarPage — TV 1396 in Ukrainian', () => {
    test('texts in Ukrainian, links with /uk', async () => {
        await renderPage('tv', 1396, 1, 'uk');

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Схожі телешоу');
        expect(within(screen.getByRole('navigation', { name: 'Навігаційний ланцюжок' })).getAllByRole('link').map(link => link.getAttribute('href')))
            .toEqual([ '/uk', '/uk/tv-shows', '/uk/tv-shows/1396' ]);
        expect(screen.getByRole('link', { name: /До телешоу/ })).toHaveAttribute('href', '/uk/tv-shows/1396');
        within(screen.getByTestId('similar-list')).getAllByRole('link').forEach(link => {
            expect(link.getAttribute('href')).toMatch(/^\/uk\/tv-shows\/\d+$/);
        });
    });
});
