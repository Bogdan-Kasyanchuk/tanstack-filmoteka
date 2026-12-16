import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { screen, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { Locale } from '@/lib/locale';
import { loadTrending } from '@/tmdb/lists.server';
import { loadMediaDetails, loadReviews } from '@/tmdb/media.server';
import type { Media } from '@/tmdb/schemas/cards';
import type { MediaDetails } from '@/tmdb/schemas/media';

import { readFixture } from '../../../tests/fixtures/tmdb/lookup';
import { server } from '../../../tests/setup';
import { stubDialog, unstubDialog } from '../../../tests/unit/dialog';
import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';
import { stubResizeObserver } from '../../../tests/unit/resizeObserver';
import { renderAtUrl } from '../../../tests/unit/router';

import { detailsQueries } from './detailsQueries';
import MediaDetailsPage from './MediaDetailsPage';

// spec «Details page content», «Details hero», «Details statistics»,
// «Overview and facts», «Seasons», «Cast and crew»; page-movie-tv-details, D13.
// Дані — з фікстур через ті самі `load*`, що й на сервері (MSW), покладені в
// кеш під ключами `detailsQueries`: так сторінка не чекає запитів.
//
// Відгуки кладе `prefetchInfiniteQuery`, як `loader` (D2): server fn без
// плагіна Start у Vitest не працює, тож `queryFn` опцій відгуків підмінено на
// `loadReviews` — те, що стоїть за `getReviews` на сервері. Помилка TMDB лишає
// запит у стані помилки, а не кидає.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

vi.mock('@/tmdb/media', async importOriginal => {
    const actual = await importOriginal<typeof import('@/tmdb/media')>();

    return {
        ...actual,
        reviewsInfiniteQueryOptions: (input: { media: Media, id: number }) => ({
            ...actual.reviewsInfiniteQueryOptions(input),
            queryFn: ({ pageParam }: { pageParam: number }) => loadReviews({ ...input, page: pageParam })
        })
    };
});

beforeEach(() => {
    stubMatchMedia();
    stubIntersectionObserver();
    stubResizeObserver();
    stubDialog();
});

afterEach(() => {
    unstubDialog();
    vi.unstubAllGlobals();
});

const PREFIX: Record<Locale, string> = { en: '', uk: '/uk' };
const SECTION: Record<Media, string> = { movie: 'movies', tv: 'tv-shows' };

async function renderPage(media: Media, id: number, locale: Locale, patch?: (details: MediaDetails) => MediaDetails) {
    const url = `${ PREFIX[ locale ] }/${ SECTION[ media ] }/${ id }`;
    // `detailsQueries` бере мову з адреси — як сторінка.
    window.history.replaceState(null, '', url);

    const queries = detailsQueries(media, id);
    const [ details, trending ] = await Promise.all([
        loadMediaDetails({ media, id, locale }),
        loadTrending({ type: media, time: 'day', page: 1, locale })
    ]);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    queryClient.setQueryData(queries.details.queryKey, patch ? patch(details) : details);
    queryClient.setQueryData(queries.trending.queryKey, trending);
    await queryClient.prefetchInfiniteQuery(queries.reviews);

    await renderAtUrl(
        <QueryClientProvider client={ queryClient }>
            <MediaDetailsPage
                media={ media }
                id={ id }
            />
        </QueryClientProvider>,
        url
    );
}

// Плитка статистики з цим текстом: число й підпис у ній — окремі елементи.
function statTile(text: string) {
    return screen.getByText((_, element) => {
        return element?.textContent === text
            && Array.from(element.children).every(child => child.textContent !== text);
    });
}

function headings(level: number) {
    return screen.getAllByRole('heading', { level }).map(heading => heading.textContent);
}

function tabs() {
    return within(screen.getByRole('navigation', { name: 'Sections' }))
        .getAllByRole('link')
        .map(link => link.textContent);
}

describe('MediaDetailsPage — movie 550', () => {
    test('h1, badges, tagline; sections in order without Seasons and Networks', async () => {
        await renderPage('movie', 550, 'en');

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Fight Club');
        expect(screen.getByText('Movie')).toBeInTheDocument();
        expect(screen.getByText('1999')).toBeInTheDocument();
        expect(screen.getByText('Mischief. Mayhem. Soap.')).toBeInTheDocument();
        expect(headings(2)).toEqual([ 'Overview', 'Cast', 'Crew', 'Videos', 'Production companies', 'Recommendations', 'Reviews', 'Trending today' ]);
        expect(tabs()).toEqual([ 'Cast 75', 'Crew 187', 'Videos 3', 'Production companies 5', 'Recommendations', 'Reviews 14' ]);
    });

    test('statistics tiles — score, votes, runtime', async () => {
        await renderPage('movie', 550, 'en');

        // Кільце оцінки — у тій самій плитці, що й «User score».
        const score = screen.getByText('User score').parentElement?.parentElement;

        expect(score).toHaveTextContent('8.4');
        expect(score).toHaveTextContent('User score 33,595 votes');
        expect(statTile('2h 19m runtime')).toBeInTheDocument();
    });

    test('facts in order, website as a link', async () => {
        await renderPage('movie', 550, 'en');

        const facts = screen.getAllByRole('term').map(term => [ term.textContent, term.nextElementSibling?.textContent ]);

        expect(facts).toEqual([
            [ 'Release', 'October 15, 1999' ],
            [ 'Original language', 'English' ],
            [ 'Budget', '$63,000,000' ],
            [ 'Revenue', '$100,853,753' ],
            [ 'Spoken languages', 'English' ],
            [ 'Countries', 'Germany • United States' ],
            [ 'WebSite', 'https://www.20thcenturystudios.com/movies/fight-club' ]
        ]);
        expect(screen.getByRole('link', { name: 'https://www.20thcenturystudios.com/movies/fight-club' }))
            .toHaveAttribute('target', '_blank');
    });

    test('Crew starts with Directing; social links named by provider', async () => {
        await renderPage('movie', 550, 'en');

        const crew = screen.getByRole('region', { name: 'Crew' });

        expect(within(crew).getAllByRole('heading', { level: 3 })[ 0 ]).toHaveTextContent('Directing');
        expect(within(crew).getByRole('link', { name: /^David Fincher Director/ })).toBeInTheDocument();

        for (const name of [ 'IMDb', 'Wikidata', 'Facebook' ]) {
            expect(screen.getByRole('link', { name })).toHaveAttribute('target', '_blank');
        }
    });

    test('"Watch trailer" is an anchor to #videos; the trending link leads to today\'s movies', async () => {
        await renderPage('movie', 550, 'en');

        expect(screen.getByRole('link', { name: 'Watch trailer' })).toHaveAttribute('href', '#videos');
        expect(screen.getByRole('link', { name: 'All trending movies today' })).toHaveAttribute('href', '/trending?type=movie');
    });

    test('no videos — no Videos section, tab or "Watch trailer"', async () => {
        await renderPage('movie', 550, 'en', details => ({ ...details, videos: [] }));

        expect(headings(2)).not.toContain('Videos');
        expect(tabs().some(tab => tab?.startsWith('Videos'))).toBe(false);
        expect(screen.queryByRole('link', { name: 'Watch trailer' })).toBeNull();
    });
});

// spec «Details render on the server», «Reviews failure», «Details section
// tabs» (D2): секція Reviews і її пункт — з однієї умови: запит відгуків
// успішний і є хоч один відгук з текстом.
describe('MediaDetailsPage — reviews', () => {
    const REVIEWS_PATH = '*/movie/550/reviews';

    test('reviews from the loader — "Reviews 14" is the last tab, six reviews in the first render', async () => {
        await renderPage('movie', 550, 'en');

        expect(tabs().at(-1)).toBe('Reviews 14');
        expect(within(screen.getByRole('region', { name: 'Reviews' })).getAllByRole('article')).toHaveLength(6);
    });

    test('reviews failed — the page stays, no Reviews section or tab', async () => {
        server.use(http.get(REVIEWS_PATH, () => HttpResponse.json({}, { status: 500 })));
        await renderPage('movie', 550, 'en');

        expect(screen.getByRole('heading', { level: 1, name: 'Fight Club' })).toBeInTheDocument();
        expect(headings(2)).not.toContain('Reviews');
        expect(tabs().some(tab => tab?.startsWith('Reviews'))).toBe(false);
    });

    test('only reviews with blank text — no Reviews section or tab', async () => {
        const fixture = readFixture('movie-550-reviews.en.json') as { results: { content: string }[] };

        server.use(http.get(REVIEWS_PATH, () => HttpResponse.json({
            ...fixture,
            results: fixture.results.map(review => ({ ...review, content: ' ' }))
        })));
        await renderPage('movie', 550, 'en');

        expect(headings(2)).not.toContain('Reviews');
        expect(tabs().some(tab => tab?.startsWith('Reviews'))).toBe(false);
    });
});

describe('MediaDetailsPage — TV 1396', () => {
    test('sections in order with Seasons and Networks', async () => {
        await renderPage('tv', 1396, 'en');

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Breaking Bad');
        expect(screen.getByText('TV show')).toBeInTheDocument();
        expect(headings(2)).toEqual([
            'Overview', 'Seasons', 'Cast', 'Crew', 'Videos', 'Networks', 'Production companies', 'Recommendations', 'Reviews', 'Trending today'
        ]);
        expect(tabs()[ 0 ]).toBe('Seasons 6');
        expect(screen.getByRole('link', { name: 'All trending TV shows today' })).toHaveAttribute('href', '/trending?type=tv');
    });

    test('Specials last; season card links to its page', async () => {
        await renderPage('tv', 1396, 'en');

        const seasons = within(screen.getByRole('region', { name: 'Seasons' })).getAllByRole('link');

        expect(seasons).toHaveLength(6);
        expect(seasons.at(-1)).toHaveTextContent(/^Specials/);
        expect(seasons[ 0 ]).toHaveTextContent(/^Season 1/);
        expect(seasons[ 0 ]).toHaveAttribute('href', '/tv-shows/1396/season/1');
    });

    test('uk — title, plural statistics, creators and the AMC network', async () => {
        await renderPage('tv', 1396, 'uk');

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Пуститися берега');
        expect(statTile('5 сезонів')).toBeInTheDocument();
        expect(statTile('62 епізоди')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Вінс Ґілліґан' })).toHaveAttribute('href', '/uk/people/66633');
        expect(within(screen.getByRole('region', { name: 'Мережі' })).getByText('AMC')).toBeInTheDocument();
    });
});
