import { useTexture } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import ReactThreeTestRenderer from '@react-three/test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { type ReactNode, act, useLayoutEffect } from 'react';
import { type BufferGeometry, type Mesh, type MeshBasicMaterial, type Object3D, Quaternion, Texture, Vector3 } from 'three';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import { SceneContext, type SceneContextValue } from '@/components/scene/sceneContext';
import { tmdbTextureUrl } from '@/lib/tmdbImage';
import { loadTrending } from '@/tmdb/lists.server';
import type { Card, Page } from '@/tmdb/schemas/cards';

import { stubMatchMedia } from '../../../tests/unit/matchMedia';

import LostReelScene, { ReelWorld, type ReelWorldProps } from './LostReelScene';
import { REEL_DESKTOP, REEL_MOBILE, filmPoints, frameCenter } from './reelLayout';

// Сцена 404 (3d-404-lost-reel, D3–D7; spec app-shell «Falling posters on the
// not-found page», «Grab and throw the posters»). Без WebGL, але фізика справжня.
const { fetchTrending, canvasChildren } = vi.hoisted(() => ({
    fetchTrending: vi.fn(),
    canvasChildren: { current: null as unknown }
}));

vi.mock('@react-three/drei', () => ({
    PerspectiveCamera: () => null,
    useCursor: vi.fn(),
    useTexture: vi.fn()
}));
vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));
vi.mock('@/tmdb/lists', async importOriginal => {
    const lists = await importOriginal<typeof import('@/tmdb/lists')>();

    return {
        ...lists,
        trendingQueryOptions: (input: Parameters<typeof lists.trendingQueryOptions>[ 0 ]) => ({
            ...lists.trendingQueryOptions(input),
            queryFn: () => fetchTrending(input)
        })
    };
});
// Полотна в jsdom немає: запам'ятовуємо, що сцена в нього поклала.
vi.mock('@/components/scene/SceneCanvas', () => ({
    default: (props: { children: ReactNode }) => {
        canvasChildren.current = props.children;

        return <div data-testid="canvas" />;
    }
}));

const DESKTOP = { width: 1360, height: 760 };
const MOBILE = { width: 390, height: 610 };
const STEP = 1 / 60;
const URLS = [ 'a', 'b', 'c', 'd', 'e' ];

type Renderer = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>;

let renderer: Renderer | undefined;
// Полотно тест-рендерера: справжній `<canvas>` jsdom, лише без захоплення вказівника.
let element: HTMLCanvasElement;

function CanvasProbe() {
    const canvas = useThree(state => state.gl.domElement);

    useLayoutEffect(() => {
        element = canvas;
    }, [ canvas ]);

    return null;
}

beforeEach(() => {
    stubMatchMedia({ '(min-width: 768px)': true });
    fetchTrending.mockReset();
    canvasChildren.current = null;
    vi.mocked(useTexture).mockReset().mockImplementation(((urls: string[]) => (
        urls.map(url => Object.assign(new Texture(), { name: url }))
    )) as never);
});

afterEach(async () => {
    await renderer?.unmount();
    renderer = undefined;
    vi.unstubAllGlobals();
});

function objects(name: string) {
    const found: Object3D[] = [];

    renderer!.scene.instance.traverse((object: Object3D) => {
        if (object.name === name) {
            found.push(object);
        }
    });

    return found;
}

const posters = () => objects('poster').map(object => object.getWorldPosition(new Vector3()));

// Кадри по одному: `advanceFrames(n)` проганяє підписників по черзі, а не кадрами.
async function frames(count: number) {
    for (let frame = 0; frame < count; frame++) {
        await act(async () => {
            await renderer!.advanceFrames(1, STEP);
        });
    }
}

const seconds = (value: number) => frames(Math.round(value / STEP));

async function mount(ui: ReactNode, size: { width: number, height: number }) {
    renderer = await ReactThreeTestRenderer.create(ui, size);
    // WASM фізики вантажиться, доки він не готовий, сцена чекає в `<Suspense>`.
    await vi.waitFor(async () => {
        await act(async () => undefined);
        expect(objects('poster').length).toBeGreaterThan(0);
    }, { timeout: 5000 });
}

async function renderWorld(options: { props?: Partial<ReelWorldProps>, size?: typeof DESKTOP, started?: boolean } = {}) {
    const scene: SceneContextValue = { frameloop: 'demand', reducedMotion: false, onReady: vi.fn(), onFail: vi.fn() };
    const onRest = vi.fn();
    const world = (frameloop: SceneContextValue[ 'frameloop' ]) => (
        <SceneContext value={ { ...scene, frameloop } }>
            <CanvasProbe />
            <ReelWorld
                kind="desktop"
                posters={ URLS }
                driftOf={ () => 0 }
                onRest={ onRest }
                { ...options.props }
            />
        </SceneContext>
    );

    await mount(world('demand'), options.size ?? DESKTOP);

    const appear = async () => {
        await act(async () => {
            await renderer!.update(world('always'));
        });
    };

    if (options.started !== false) {
        await appear();
        await seconds(0.3);
    }

    return { onRest, appear };
}

describe('posters of the day', () => {
    let trends: Page<Card>;

    beforeAll(async () => {
        trends = await loadTrending({ type: 'all', time: 'day', page: 1, locale: 'en' });
    });

    function renderScene() {
        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

        return render(
            <QueryClientProvider client={ client }>
                <LostReelScene
                    driftOf={ () => 0 }
                    onRest={ vi.fn() }
                />
            </QueryClientProvider>
        );
    }

    async function pictures() {
        const scene: SceneContextValue = { frameloop: 'demand', reducedMotion: false, onReady: vi.fn(), onFail: vi.fn() };

        await mount(<SceneContext value={ scene }>{ canvasChildren.current as ReactNode }</SceneContext>, DESKTOP);

        return objects('poster').map(object => (
            (object as Mesh<BufferGeometry, MeshBasicMaterial>).material.map?.name ?? null
        ));
    }

    test('nothing is drawn while the trends load', async () => {
        fetchTrending.mockReturnValue(new Promise(() => undefined));

        const { queryByTestId } = renderScene();

        await act(async () => undefined);

        expect(fetchTrending).toHaveBeenCalledWith({ type: 'all', time: 'day', page: 1, locale: 'en' });
        expect(queryByTestId('canvas')).toBeNull();
    });

    test('people and titles without a poster are skipped', async () => {
        const media = trends.results.filter(item => item.media !== 'person' && item.posterPath);
        const person = { key: 'person-1', media: 'person', id: 1, name: 'Somebody', profilePath: '/face.jpg' } as Card;
        const bare = { ...media[ 0 ]!, key: 'movie-0', posterPath: null } as Card;

        fetchTrending.mockResolvedValue({ ...trends, results: [ person, bare, ...media ] });

        const { findByTestId } = renderScene();

        await findByTestId('canvas');

        expect(await pictures()).toEqual(media.slice(0, 5).map(item => (
            tmdbTextureUrl('poster', (item as { posterPath: string }).posterPath, 342)
        )));
    });

    test('the trends failed: empty frames', async () => {
        fetchTrending.mockRejectedValue(new Error('TMDB'));

        const { findByTestId } = renderScene();

        await findByTestId('canvas');

        expect(await pictures()).toEqual([ null, null, null, null, null ]);
    });
});

describe('fall', () => {
    test('starts from the flat frames, wherever they have drifted, and waits for the canvas', async () => {
        const { appear } = await renderWorld({ props: { driftOf: (_kind, index) => -4 * index }, started: false });

        const start = REEL_DESKTOP.frames.map((frame, index) => {
            const [ x, y ] = frameCenter(frame, { width: 1280, height: 760 });

            return [ x, y + 4 * index / 100, 0 ];
        });
        const expectStart = () => {
            posters().forEach((position, index) => {
                expect(position.toArray().map(value => Math.round(value * 1e4) / 1e4))
                    .toEqual(start[ index ]!.map(value => Math.round(value * 1e4) / 1e4));
            });
        };

        // Полотно ще не показано: скільки б кадрів не минуло, ніхто не рухається.
        await seconds(1);
        expectStart();

        await appear();
        await seconds(0.2);
        expectStart();

        await seconds(0.5);
        expect(posters()[ 0 ]!.y).toBeLessThan(start[ 0 ]![ 1 ]! - 0.3);
    });

    test.each([
        { kind: 'desktop', size: DESKTOP, reel: REEL_DESKTOP },
        { kind: 'mobile', size: MOBILE, reel: REEL_MOBILE }
    ] as const)('$kind: after five seconds the posters lie inside the walls and face the viewer', async ({ kind, size, reel }) => {
        await renderWorld({ props: { kind }, size });
        await seconds(5);

        const settled = objects('poster');

        expect(settled).toHaveLength(reel.frames.length);

        for (const poster of settled) {
            const position = poster.getWorldPosition(new Vector3());
            const normal = new Vector3(0, 0, 1).applyQuaternion(poster.getWorldQuaternion(new Quaternion()));

            expect(Math.abs(position.x)).toBeLessThan((size.width / 2 - reel.margin) / 100);
            expect(Math.abs(position.z)).toBeLessThan(reel.depth);
            // Нижня третина блоку.
            expect(position.y).toBeLessThan(-size.height / 600);
            expect(position.y).toBeGreaterThan(-size.height / 200);
            expect(normal.z).toBeGreaterThan(0.6);
        }
    });
});

// Текст — перед постерами, але на яскравому постері його важко читати. На вузькому
// екрані опис закінчується за 423 px від верху блоку (320 px, обидві мови).
test.each([ 0, -4, -8, -12, -16 ])('narrow screen, frames drifted by %d px: the pile stays below the text', async drift => {
    const narrow = { width: 320, height: 600 };

    await renderWorld({ props: { kind: 'mobile', driftOf: () => drift }, size: narrow });
    await seconds(5);

    objects('poster').forEach((poster, index) => {
        const width = REEL_MOBILE.frames[ index ]!.width / 100;

        for (const [ x, y ] of [ [ -1, -1 ], [ 1, -1 ], [ 1, 1 ], [ -1, 1 ] ] as const) {
            const corner = poster.localToWorld(new Vector3(x * width / 2, y * width * 0.75, 0));
            const top = narrow.height / 2 - corner.y * 100 * REEL_MOBILE.perspective / (REEL_MOBILE.perspective - corner.z);

            expect(top).toBeGreaterThan(423);
        }
    });
});

describe('film', () => {
    test('sags between its ends and comes to rest', async () => {
        const { onRest } = await renderWorld();
        const start = filmPoints({ width: 1280, height: 760 }, 25);

        await seconds(6);

        const film = objects('film-point').map(object => object.getWorldPosition(new Vector3()));
        const position = (objects('film')[ 0 ] as Mesh).geometry.getAttribute('position');

        expect(film).toHaveLength(25);

        for (const end of [ 0, 24 ]) {
            expect(film[ end ]!.x).toBeCloseTo(start[ end ]![ 0 ], 3);
            expect(film[ end ]!.y).toBeCloseTo(start[ end ]![ 1 ], 3);
        }

        expect(film[ 12 ]!.y).toBeLessThan(start[ 12 ]![ 1 ] - 0.5);
        expect([ ...position.array ].every(Number.isFinite)).toBe(true);
        expect(onRest).toHaveBeenLastCalledWith(true);
    });

    test.each([
        { kind: 'desktop', size: DESKTOP },
        { kind: 'mobile', size: MOBILE }
    ] as const)('$kind: too long for the block, it lies on the floor and stays in sight', async ({ kind, size }) => {
        const { onRest } = await renderWorld({ props: { kind }, size });

        await seconds(6);

        const heights = objects('film-point').map(object => object.getWorldPosition(new Vector3()).y);

        // Підлога — на 20 px вище від краю блоку.
        expect(Math.min(...heights)).toBeGreaterThan(-size.height / 200 + 0.2);
        expect(onRest).toHaveBeenLastCalledWith(true);
    });
});

describe('grab and throw', () => {
    const point = (type: string, x: number, y: number) => {
        element.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, buttons: 1, bubbles: true }));
    };

    // Де постер на екрані: перспектива від центра полотна.
    function onScreen(index: number) {
        const { x, y, z } = posters()[ index ]!;
        const zoom = 12 / (12 - z);

        return { x: DESKTOP.width / 2 + x * zoom * 100, y: DESKTOP.height / 2 - y * zoom * 100 };
    }

    async function grab(index: number, event: Partial<PointerEvent> = {}) {
        const at = onScreen(index);

        element.setPointerCapture = vi.fn();
        await act(async () => {
            const poster = renderer!.scene.findAll(node => node.instance.name === 'poster')[ index ]!;

            await renderer!.fireEvent(poster, 'pointerDown', {
                stopPropagation: vi.fn(),
                nativeEvent: { pointerId: 1, isPrimary: true, button: 0, offsetX: at.x, offsetY: at.y, ...event }
            });
        });

        return at;
    }

    async function settled() {
        const scene = await renderWorld();

        await seconds(6);
        scene.onRest.mockClear();

        return scene;
    }

    // Рука веде постер у точку за `steps` кадрів.
    async function move(from: { x: number, y: number }, to: { x: number, y: number }, steps: number) {
        for (let step = 1; step <= steps; step++) {
            point('pointermove', from.x + (to.x - from.x) * step / steps, from.y + (to.y - from.y) * step / steps);
            await frames(1);
        }
    }

    test('touching a poster wakes the scene, letting go brings it back to rest', async () => {
        const { onRest } = await settled();

        await grab(0);

        expect(element.setPointerCapture).toHaveBeenCalledWith(1);
        expect(onRest).toHaveBeenLastCalledWith(false);

        await seconds(1);
        // Доки постер у руці, спокою немає, хоч він і не рухається.
        expect(onRest).toHaveBeenCalledTimes(1);

        point('lostpointercapture', 0, 0);
        await seconds(6);

        expect(onRest).toHaveBeenLastCalledWith(true);
    });

    test('the poster follows the pointer; held still and let go, it drops', async () => {
        await settled();

        const from = await grab(0);

        await move(from, { x: 680, y: 200 }, 30);
        await seconds(0.7);

        const held = onScreen(0);

        expect(Math.abs(held.x - 680)).toBeLessThan(8);
        expect(Math.abs(held.y - 200)).toBeLessThan(8);

        point('lostpointercapture', 0, 0);
        await seconds(0.4);

        const dropped = onScreen(0);

        expect(Math.abs(dropped.x - 680)).toBeLessThan(30);
        expect(dropped.y).toBeGreaterThan(300);
    });

    test('let go on the move, it flies on the same way', async () => {
        await settled();

        const from = await grab(0);

        await move(from, { x: 400, y: 200 }, 30);
        await move({ x: 400, y: 200 }, { x: 650, y: 200 }, 10);
        point('lostpointercapture', 0, 0);

        const released = onScreen(0);

        await seconds(0.2);

        expect(onScreen(0).x).toBeGreaterThan(released.x + 80);
    });

    test('pulled and thrown far outside, it stays inside the walls', async () => {
        await settled();

        const from = await grab(0);

        await move(from, { x: 680, y: 300 }, 20);
        await move({ x: 680, y: 300 }, { x: 9000, y: 4000 }, 5);
        await seconds(1.5);
        point('lostpointercapture', 0, 0);
        await seconds(3);

        for (const { x, y, z } of posters()) {
            expect(Math.abs(x)).toBeLessThan(6.4);
            expect(y).toBeGreaterThan(-3.8);
            expect(Math.abs(z)).toBeLessThan(0.8);
        }
    });

    test('a hidden tab lets the poster go', async () => {
        await settled();

        const from = await grab(0);

        await move(from, { x: 680, y: 200 }, 30);

        const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');

        document.dispatchEvent(new Event('visibilitychange'));
        visibility.mockRestore();
        await seconds(3);

        expect(onScreen(0).y).toBeGreaterThan(500);
    });

    test.each([
        { name: 'the right button', event: { button: 2 } },
        { name: 'a second finger', event: { isPrimary: false } }
    ])('$name does not take a poster', async ({ event }) => {
        const { onRest } = await settled();

        await grab(0, event);

        expect(onRest).not.toHaveBeenCalled();
    });

    test('a finger on a poster does not scroll the page, beside it — does', async () => {
        await settled();

        const touch = () => {
            const event = new Event('touchstart', { cancelable: true, bubbles: true });

            element.dispatchEvent(event);

            return event.defaultPrevented;
        };

        expect(touch()).toBe(false);

        await grab(0);

        expect(touch()).toBe(true);

        point('lostpointercapture', 0, 0);

        expect(touch()).toBe(false);
    });
});
