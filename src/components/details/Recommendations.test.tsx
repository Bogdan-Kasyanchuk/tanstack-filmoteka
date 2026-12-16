import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { loadMediaDetails, loadRecommendations } from '@/tmdb/media.server';
import type { MediaCard, Page } from '@/tmdb/schemas/cards';
import type { MovieDetails } from '@/tmdb/schemas/media';

import { readFixture } from '../../../tests/fixtures/tmdb/lookup';
import { recordingTmdbHandler, tmdbPath } from '../../../tests/msw/tmdb';
import { server } from '../../../tests/setup';
import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';
import { renderAtUrl } from '../../../tests/unit/router';

import { detailsQueries } from './detailsQueries';

// Червоні тести 👤-задачі 6.2 (spec «Recommendations with load more»; D3;
// баг 4.1): `Recommendations` — секція `id="recommendations"` з h2
// «Recommendations», сітка карток і «Load more».
//
// Як тест рендерить компонент: `<Recommendations media="movie" id={ 550 } />`,
// деталі фільму вже в кеші під `detailsQueries('movie', 550).details` (як
// після `loader`). Звідти — перша сторінка й час отримання деталей.
//
// Наступні сторінки — з фікстур MSW: server fn без плагіна Start у Vitest не
// працює, тож `queryFn` опцій тут підмінено на `loadRecommendations`, що
// стоїть за `getRecommendations` на сервері. Решта опцій — твої.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

vi.mock('@/tmdb/media', async importOriginal => {
    const actual: Record<string, unknown> = await importOriginal();
    const options = actual.recommendationsInfiniteQueryOptions;

    if (typeof options !== 'function') {
        return actual;
    }

    return {
        ...actual,
        recommendationsInfiniteQueryOptions: (input: { media: 'movie' | 'tv', id: number, locale: 'en' | 'uk' }, first: unknown) => ({
            ...options(input, first),
            queryFn: ({ pageParam }: { pageParam: number }) => loadRecommendations({ ...input, page: pageParam })
        })
    };
});

// Компонента ще немає: `import.meta.glob` дає порожній об'єкт замість помилки
// компіляції, тож `yarn typecheck` лишається зеленим до 6.2.
const modules = import.meta.glob<{ default: ComponentType<{ media: 'movie' | 'tv', id: number }> }>(
    './Recommendations.tsx',
    { eager: true }
);

const Recommendations = modules[ './Recommendations.tsx' ]?.default;

const RECOMMENDATIONS_PATH = '*/movie/550/recommendations';

let requests: URL[];

beforeEach(() => {
    stubMatchMedia();
    stubIntersectionObserver();
    requests = [];
    server.use(recordingTmdbHandler(requests));
});

afterEach(() => {
    vi.unstubAllGlobals();
});

async function renderRecommendations(patch?: (page: Page<MediaCard>) => Page<MediaCard>) {
    expect(Recommendations, 'src/components/details/Recommendations.tsx has a default export').toBeTypeOf('function');

    const Component = Recommendations!;
    const details = await loadMediaDetails({ media: 'movie', id: 550, locale: 'en' }) as MovieDetails;
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    window.history.replaceState(null, '', '/movies/550');
    queryClient.setQueryData(
        detailsQueries('movie', 550).details.queryKey,
        patch ? { ...details, recommendations: patch(details.recommendations) } : details
    );
    requests.length = 0;

    await renderAtUrl(
        <QueryClientProvider client={ queryClient }>
            <Component
                media="movie"
                id={ 550 }
            />
        </QueryClientProvider>,
        '/movies/550'
    );
}

function cards() {
    return within(screen.getByRole('region', { name: 'Recommendations' })).getAllByRole('link');
}

function loadMore() {
    return screen.getByRole('button', { name: 'Load more' });
}

function recommendationRequests() {
    return requests.filter(url => tmdbPath(url) === 'movie/550/recommendations');
}

describe('Recommendations', () => {
    test('first page from details — 20 cards without a request', async () => {
        await renderRecommendations();

        expect(screen.getByRole('heading', { level: 2, name: 'Recommendations' })).toBeInTheDocument();
        expect(cards()).toHaveLength(20);
        expect(recommendationRequests()).toHaveLength(0);
    });

    test('Load more adds page 2 below page 1: 20 → 40, the first 20 stay', async () => {
        await renderRecommendations();

        const firstTwenty = cards().map(card => card.getAttribute('href'));

        fireEvent.click(loadMore());

        await vi.waitFor(() => {
            expect(cards()).toHaveLength(40);
        });
        expect(cards().slice(0, 20).map(card => card.getAttribute('href'))).toEqual(firstTwenty);
        expect(recommendationRequests().map(url => url.searchParams.get('page'))).toEqual([ '2' ]);
    });

    test('the button is busy while the next page loads', async () => {
        let release = () => {};
        const gate = new Promise<void>(resolve => {
            release = resolve;
        });

        server.use(http.get(RECOMMENDATIONS_PATH, async () => {
            await gate;

            return HttpResponse.json(readFixture('movie-550-recommendations-p2.en.json'));
        }));
        await renderRecommendations();

        fireEvent.click(loadMore());

        await vi.waitFor(() => {
            expect(screen.getByRole('button', { name: 'Load more' })).toHaveAttribute('aria-busy', 'true');
        });
        expect(cards()).toHaveLength(20);

        release();

        await vi.waitFor(() => {
            expect(cards()).toHaveLength(40);
        });
    });

    test('page 2 fails — the 20 cards stay, an error with "Try again"; retry succeeds → 40', async () => {
        server.use(http.get(RECOMMENDATIONS_PATH, () => HttpResponse.json({}, { status: 500 })));
        await renderRecommendations();

        fireEvent.click(loadMore());

        expect(await screen.findByText('Couldn’t load more. Check your connection and try again.')).toBeInTheDocument();
        expect(cards()).toHaveLength(20);

        server.resetHandlers();
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

        await vi.waitFor(() => {
            expect(cards()).toHaveLength(40);
        });
        expect(screen.queryByText('Couldn’t load more. Check your connection and try again.')).toBeNull();
    });

    test('the only page — no Load more', async () => {
        await renderRecommendations(page => ({ ...page, totalPages: 1 }));

        expect(cards()).toHaveLength(20);
        expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
    });

    test('a card repeated on page 2 is shown once', async () => {
        const first = readFixture('movie-550.en.json').recommendations.results[ 0 ];
        const second = readFixture('movie-550-recommendations-p2.en.json');

        server.use(http.get(RECOMMENDATIONS_PATH, () => HttpResponse.json({
            ...second,
            results: [ first, ...second.results.slice(1) ]
        })));
        await renderRecommendations();

        fireEvent.click(loadMore());

        await vi.waitFor(() => {
            expect(cards()).toHaveLength(39);
        });

        const hrefs = cards().map(card => card.getAttribute('href'));

        expect(new Set(hrefs).size).toBe(hrefs.length);
    });
});
