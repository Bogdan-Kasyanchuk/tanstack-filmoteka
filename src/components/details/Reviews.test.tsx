import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, screen, within } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { loadReviews } from '@/tmdb/media.server';
import type { Page } from '@/tmdb/schemas/cards';
import type { Review } from '@/tmdb/schemas/reviews';
import { parseReviewText } from '@/tmdb/schemas/reviewText';

import { recordingTmdbHandler, tmdbPath } from '../../../tests/msw/tmdb';
import { server } from '../../../tests/setup';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';
import { stubResizeObserver } from '../../../tests/unit/resizeObserver';
import { renderAtUrl } from '../../../tests/unit/router';

import { detailsQueries } from './detailsQueries';
import Reviews from './Reviews';

// Reviews (spec «Reviews», D4) на фікстурі `movie-550-reviews`: 14 відгуків
// однією сторінкою TMDB. Перша сторінка вже в кеші під
// `detailsQueries('movie', 550).reviews` — як після `loader` (👤 8.2).
//
// Server fn без плагіна Start у Vitest не працює, тож `queryFn` опцій
// підмінено на `loadReviews` — те, що стоїть за `getReviews` на сервері.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

vi.mock('@/tmdb/media', async importOriginal => {
    const actual = await importOriginal<typeof import('@/tmdb/media')>();

    return {
        ...actual,
        reviewsInfiniteQueryOptions: (input: { media: 'movie' | 'tv', id: number }) => ({
            ...actual.reviewsInfiniteQueryOptions(input),
            queryFn: ({ pageParam }: { pageParam: number }) => loadReviews({ ...input, page: pageParam })
        })
    };
});

const REVIEWS_PATH = '*/movie/550/reviews';
const LOAD_MORE_ERROR = 'Couldn’t load more. Check your connection and try again.';

let requests: URL[];

beforeEach(() => {
    stubMatchMedia();
    stubResizeObserver();
    requests = [];
    server.use(recordingTmdbHandler(requests));
});

afterEach(() => {
    vi.unstubAllGlobals();
});

const fightClub = () => loadReviews({ media: 'movie', id: 550, page: 1 });

// Друга сторінка TMDB для тестів дотягування: перша — шість відгуків з
// фікстури з `totalPages: 2`, друга — решта вісім.
async function splitInTwo() {
    const all = await fightClub();
    const first = { ...all, results: all.results.slice(0, 6), totalPages: 2 };
    const second = { ...all, page: 2, results: all.results.slice(6), totalPages: 2 };

    return { first, second };
}

// Відповідь TMDB для сторінки 2 — сирий JSON, як його віддає API. Виділення
// тексту тут не важливі, тож `content` — лише склеєні фрагменти.
function rawPage(page: Page<Review>) {
    return {
        id: 550,
        page: page.page,
        total_pages: page.totalPages,
        total_results: page.totalResults,
        results: page.results.map(review => ({
            id: review.id,
            author: review.author.name,
            author_details: {
                name: review.author.name,
                username: review.author.username ?? '',
                avatar_path: review.author.avatarPath,
                rating: review.rating
            },
            content: review.content.map(run => run.text).join(''),
            created_at: review.createdAt,
            updated_at: review.updatedAt
        }))
    };
}

async function renderReviews(first?: Page<Review>) {
    const page = first ?? await fightClub();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    queryClient.setQueryData(detailsQueries('movie', 550).reviews.queryKey, { pages: [ page ], pageParams: [ 1 ] });
    requests.length = 0;

    await renderAtUrl(
        <QueryClientProvider client={ queryClient }>
            <Reviews
                media="movie"
                id={ 550 }
            />
        </QueryClientProvider>,
        '/movies/550'
    );
}

function reviews() {
    return within(screen.getByRole('region', { name: 'Reviews' })).getAllByRole('article');
}

function authors() {
    return reviews().map(review => within(review).getByRole('heading', { level: 3 }).textContent);
}

function loadMore() {
    return screen.getByRole('button', { name: 'Load more' });
}

function reviewRequests() {
    return requests.filter(url => tmdbPath(url) === 'movie/550/reviews');
}

describe('Reviews', () => {
    test('six first; Load more shows six more from what came: 6 → 12 → 14, then no button', async () => {
        await renderReviews();

        expect(screen.getByRole('heading', { level: 2, name: 'Reviews' })).toBeInTheDocument();
        expect(reviews()).toHaveLength(6);

        fireEvent.click(loadMore());
        expect(reviews()).toHaveLength(12);

        fireEvent.click(loadMore());
        expect(reviews()).toHaveLength(14);
        expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
        expect(reviewRequests()).toHaveLength(0);
    });

    test('all that came are shown, TMDB has more — Load more asks for page 2, then shows six more', async () => {
        const { first, second } = await splitInTwo();

        server.use(http.get(REVIEWS_PATH, ({ request }) => {
            requests.push(new URL(request.url));

            return HttpResponse.json(rawPage(second));
        }));
        await renderReviews(first);

        const firstSix = authors();

        fireEvent.click(loadMore());

        await vi.waitFor(() => {
            expect(reviews()).toHaveLength(12);
        });
        expect(authors().slice(0, 6)).toEqual(firstSix);
        expect(reviewRequests().map(url => url.searchParams.get('page'))).toEqual([ '2' ]);

        fireEvent.click(loadMore());
        expect(reviews()).toHaveLength(14);
        expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
    });

    test('page 2 fails — the six stay, an error with "Try again"; retry succeeds → 12', async () => {
        const { first, second } = await splitInTwo();

        server.use(http.get(REVIEWS_PATH, () => HttpResponse.json({}, { status: 500 })));
        await renderReviews(first);

        fireEvent.click(loadMore());

        expect(await screen.findByText(LOAD_MORE_ERROR)).toBeInTheDocument();
        expect(reviews()).toHaveLength(6);

        server.use(http.get(REVIEWS_PATH, () => HttpResponse.json(rawPage(second))));
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

        await vi.waitFor(() => {
            expect(reviews()).toHaveLength(12);
        });
        expect(screen.queryByText(LOAD_MORE_ERROR)).toBeNull();
    });

    // Баг 5.1: без оцінки немає бейджа, «0» не показано.
    test('a review without a rating has no rating badge', async () => {
        await renderReviews();

        const [ unrated, rated ] = reviews();

        expect(within(unrated!).queryByText('Rating')).toBeNull();
        expect(unrated!).not.toHaveTextContent(/(^|\s)0(\s|$)/);
        expect(within(rated!).getByText('Rating').parentElement).toHaveTextContent('Rating 9');
    });

    // Баг 5.2: відгук без тексту не показуємо.
    test('a review with blank text is not rendered', async () => {
        const page = await fightClub();
        const [ blank, ...rest ] = page.results;

        await renderReviews({ ...page, results: [ { ...blank!, content: [] }, ...rest ] });

        expect(authors()[ 0 ]).toBe(rest[ 0 ]!.author.name);

        fireEvent.click(loadMore());
        fireEvent.click(loadMore());
        expect(reviews()).toHaveLength(13);
    });

    test('no reviews with text — no section', async () => {
        const page = await fightClub();

        await renderReviews({ ...page, results: page.results.map(review => ({ ...review, content: [] })) });

        expect(screen.queryByRole('region', { name: 'Reviews' })).toBeNull();
    });

    // Баг 5.6: виділення автора, а не його розмітка.
    test('emphasis of the author is <em> and <strong>, no markup and no links in the text', async () => {
        await renderReviews();

        const [ , , , r96sk, , wuchak ] = reviews();

        expect(within(r96sk!).getByRole('emphasis')).toHaveTextContent('\'Fight Club\'');
        expect(r96sk!).not.toHaveTextContent('<em>');
        // `6*` і `7*` — оцінки автора, вони лишаються.
        expect(r96sk!).toHaveTextContent('give it 7*.');

        const title = 'Finding enlightenment thru beating each other to a pulp';

        expect(within(within(wuchak!).getByRole('strong')).getByRole('emphasis')).toHaveTextContent(title);
        expect(wuchak!).not.toHaveTextContent(/\*\*|_/);
    });

    test('a link in a review is shown as its text', async () => {
        const page = await fightClub();
        const [ first, ...rest ] = page.results;

        await renderReviews({
            ...page,
            results: [ { ...first!, content: parseReviewText('See [my **blog**](http://example.com) or https://example.com') }, ...rest ]
        });

        const [ card ] = reviews();

        expect(card!).toHaveTextContent('See my blog or https://example.com');
        expect(within(card!).queryByRole('link')).toBeNull();
    });

    test('author, @username, dates; avatar — TMDB photo, an absolute URL or the first letter', async () => {
        const page = await fightClub();
        const [ first, second, third ] = page.results;

        await renderReviews({
            ...page,
            results: [
                { ...first!, author: { ...first!.author, avatarPath: 'https://secure.gravatar.com/avatar/abc.jpg' } },
                second!,
                { ...third!, author: { ...third!.author, avatarPath: '/mwR7rFHoDcobAx1i61I3skzMW3U.jpg' } }
            ]
        });

        const [ gravatar, letter, tmdb ] = reviews();

        expect(gravatar!.querySelector('img')).toHaveAttribute('src', 'https://secure.gravatar.com/avatar/abc.jpg');
        expect(letter!.querySelector('img')).toBeNull();
        expect(within(letter!).getByText('B')).toHaveAttribute('aria-hidden', 'true');
        expect(tmdb!.querySelector('img')?.getAttribute('src')).toContain('/mwR7rFHoDcobAx1i61I3skzMW3U.jpg');

        expect(within(letter!).getByRole('heading', { level: 3 })).toHaveTextContent('Brett Pascoe');
        expect(letter!).toHaveTextContent('@SneekyNuts');
        expect(letter!).toHaveTextContent('Created: July 5, 2018');
        expect(letter!).toHaveTextContent('Updated: June 23, 2021');
    });
});
