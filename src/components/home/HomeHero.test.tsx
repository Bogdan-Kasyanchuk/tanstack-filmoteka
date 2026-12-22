import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import { REDUCED_MOTION_QUERY } from '@/lib/hooks/useReducedMotion';
import { loadHomeHero } from '@/tmdb/lists.server';
import type { HeroItem } from '@/tmdb/schemas/hero';

import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';
import { stubResizeObserver } from '../../../tests/unit/resizeObserver';
import { renderAtUrl } from '../../../tests/unit/router';

import HomeHero from './HomeHero';

// spec home-page: «Hero shows the current popular movie», «Hero carousel
// controls», «Hero autoplay» (reduced motion), «Hero change announcements».
// Фільми — з фікстури через той самий `loadHomeHero`, що й на сервері (MSW).
vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

let en: HeroItem[];
let uk: HeroItem[];

beforeAll(async () => {
    [ en, uk ] = await Promise.all([ loadHomeHero({ locale: 'en' }), loadHomeHero({ locale: 'uk' }) ]);
});

beforeEach(() => {
    stubMatchMedia();
    stubIntersectionObserver();
    stubResizeObserver();
    Object.defineProperty(HTMLElement.prototype, 'setPointerCapture', { configurable: true, value: vi.fn() });
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    delete (HTMLElement.prototype as Partial<HTMLElement>).setPointerCapture;
});

function hero() {
    return screen.getByRole('region', { name: /^(Popular movies|Популярні фільми)$/ });
}

function liveRegion() {
    return hero().querySelector('[aria-live]');
}

describe('HomeHero', () => {
    test('shows the first popular movie with its links', async () => {
        const first = en[ 0 ]!;

        await renderAtUrl(<HomeHero items={ en } />, '/');

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(first.title);
        expect(within(hero()).getByText('#1 Popular movie')).toBeInTheDocument();
        expect(within(hero()).getByRole('link', { name: 'More details' })).toHaveAttribute('href', `/movies/${ first.id }`);
        expect(within(hero()).getByRole('link', { name: 'All popular' })).toHaveAttribute('href', '/movies?type=popular');
    });

    test('rating, year and genres of the current movie', async () => {
        const first = en[ 0 ]!;

        await renderAtUrl(<HomeHero items={ en } />, '/');

        const region = liveRegion()!;

        expect(region).toHaveTextContent(first.date!.slice(0, 4));
        expect(region).toHaveTextContent(first.genres.slice(0, 3).join(', '));
        expect(region).toHaveTextContent(first.overview!);
    });

    test('links keep the language of the page', async () => {
        await renderAtUrl(<HomeHero items={ uk } />, '/uk');

        expect(within(hero()).getByRole('link', { name: 'Усі популярні' })).toHaveAttribute('href', '/uk/movies?type=popular');
        expect(within(hero()).getByRole('link', { name: 'Детальніше' })).toHaveAttribute('href', `/uk/movies/${ uk[ 0 ]!.id }`);
    });

    // Невідоме не рендериться: ні «0», ні порожнього бейджа чи абзацу.
    test('a movie without rating, year, genres and overview shows none of them', async () => {
        const bare: HeroItem = { ...en[ 0 ]!, score: null, date: null, genres: [], overview: null, adult: false };

        await renderAtUrl(<HomeHero items={ [ bare, ...en.slice(1) ] } />, '/');

        const region = liveRegion()!;

        expect(region.querySelectorAll('p')).toHaveLength(0);
        expect(region).toHaveTextContent(`#1 Popular movie${ bare.title }`, { normalizeWhitespace: true });
        expect(within(hero()).queryByText('18+')).not.toBeInTheDocument();
    });

    test('an adult movie has the 18+ badge', async () => {
        await renderAtUrl(<HomeHero items={ [ { ...en[ 0 ]!, adult: true }, ...en.slice(1) ] } />, '/');

        expect(within(liveRegion() as HTMLElement).getByText('18+')).toBeInTheDocument();
    });

    // «Next movie».
    test('"Next movie" shows the second movie', async () => {
        await renderAtUrl(<HomeHero items={ en } />, '/');

        const controls = screen.getByRole('group', { name: 'Popular movies carousel' });

        expect(controls).toHaveTextContent('1 / 20');

        fireEvent.click(within(controls).getByRole('button', { name: 'Next movie' }));

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(en[ 1 ]!.title);
        expect(within(hero()).getByText('#2 Popular movie')).toBeInTheDocument();
        expect(within(hero()).getByRole('link', { name: 'More details' })).toHaveAttribute('href', `/movies/${ en[ 1 ]!.id }`);
        expect(controls).toHaveTextContent('2 / 20');
    });

    // «Previous from the first wraps».
    test('"Previous movie" from the first one shows the last', async () => {
        await renderAtUrl(<HomeHero items={ en } />, '/');

        fireEvent.click(screen.getByRole('button', { name: 'Previous movie' }));

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(en[ 19 ]!.title);
        expect(screen.getByRole('group', { name: 'Popular movies carousel' })).toHaveTextContent('20 / 20');
    });

    // «Hero change announcements»: автокроки мовчать, ручні — оголошуються.
    test('the live region is off until the user changes the movie', async () => {
        await renderAtUrl(<HomeHero items={ en } />, '/');

        expect(liveRegion()).toHaveAttribute('aria-live', 'off');

        fireEvent.click(screen.getByRole('button', { name: 'Next movie' }));

        expect(liveRegion()).toHaveAttribute('aria-live', 'polite');
    });

    test('the buttons are outside the live region', async () => {
        await renderAtUrl(<HomeHero items={ en } />, '/');

        expect(within(liveRegion() as HTMLElement).queryByRole('link')).not.toBeInTheDocument();
        expect(within(liveRegion() as HTMLElement).queryByRole('button')).not.toBeInTheDocument();
    });

    // «Ring is hidden from assistive technologies».
    test('ring posters are not in the accessibility tree', async () => {
        await renderAtUrl(<HomeHero items={ en } />, '/');

        expect(within(hero()).queryAllByRole('img')).toHaveLength(0);
        expect(hero().querySelectorAll('img').length).toBeGreaterThan(0);
    });

    test('the pause toggle is not pressed at the start and is pressed after a click', async () => {
        await renderAtUrl(<HomeHero items={ en } />, '/');

        const pause = screen.getByRole('button', { name: 'Pause autoplay' });

        expect(pause).toHaveAttribute('aria-pressed', 'false');

        fireEvent.click(pause);

        expect(pause).toHaveAttribute('aria-pressed', 'true');
    });

    // «Reduced motion»: без автопрокрутки й кнопки паузи, стрілки працюють.
    test('under reduced motion there is no pause button, arrows still work', async () => {
        stubMatchMedia({ [ REDUCED_MOTION_QUERY ]: true });

        await renderAtUrl(<HomeHero items={ en } />, '/');

        expect(screen.queryByRole('button', { name: 'Pause autoplay' })).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Next movie' }));

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(en[ 1 ]!.title);
    });
});

// Самі жести перевіряє PosterRing.test; тут — що з ними робить hero (spec
// home-page «Hero ring gestures», «Hero autoplay»).
describe('ring gestures', () => {
    const heading = () => screen.getByRole('heading', { level: 1 });
    const poster = (slot: number) => hero().querySelectorAll('[data-front]')[ slot ]!;
    const pointer = { pointerId: 1, isPrimary: true, button: 0, buttons: 1 };

    test('a click on a side poster is a step of the user', async () => {
        await renderAtUrl(<HomeHero items={ en } />, '/');

        fireEvent.click(poster(2));

        expect(heading()).toHaveTextContent(en[ 2 ]!.title);
        expect(liveRegion()).toHaveAttribute('aria-live', 'polite');
    });

    test('the front poster opens the current movie in the language of the page', async () => {
        const { router } = await renderAtUrl(<HomeHero items={ uk } />, '/uk');

        fireEvent.click(poster(1));
        await act(async () => {
            fireEvent.click(poster(1));
        });

        expect(router.state.location.publicHref).toBe(`/uk/movies/${ uk[ 1 ]!.id }`);
    });

    test('while the ring is held, the movie does not change; released — the next one in five seconds', async () => {
        vi.useFakeTimers({ toFake: [ 'setTimeout', 'clearTimeout' ] });
        await renderAtUrl(<HomeHero items={ en } />, '/');

        fireEvent.pointerDown(poster(0), { ...pointer, clientX: 300 });
        fireEvent.pointerMove(poster(0), { ...pointer, clientX: 270 });
        await act(() => vi.advanceTimersByTimeAsync(10_000));

        expect(heading()).toHaveTextContent(en[ 0 ]!.title);

        fireEvent.pointerUp(poster(0), { ...pointer, buttons: 0, clientX: 270 });
        await act(() => vi.advanceTimersByTimeAsync(4900));

        expect(heading()).toHaveTextContent(en[ 0 ]!.title);

        await act(() => vi.advanceTimersByTimeAsync(200));

        expect(heading()).toHaveTextContent(en[ 1 ]!.title);
    });
});
