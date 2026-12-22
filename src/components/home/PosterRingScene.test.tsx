import { useTexture } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import ReactThreeTestRenderer from '@react-three/test-renderer';
import { use, useLayoutEffect } from 'react';
import { MathUtils, type Mesh, type MeshBasicMaterial, type MeshLambertMaterial, type Object3D, type SpotLight, Texture, Vector3 } from 'three';
import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import { SceneContext, type SceneContextValue } from '@/components/scene/sceneContext';
import { tmdbTextureUrl } from '@/lib/tmdbImage';
import { loadHomeHero } from '@/tmdb/lists.server';
import type { HeroItem } from '@/tmdb/schemas/hero';

import { RingPosters, type RingPostersProps } from './PosterRingScene';
import { RING_DESKTOP, ringPosition } from './ringGeometry';
import { RING_SLOTS, ringSlots } from './ringSlots';

// 3D-кільце hero (3d-home-poster-ring, D2–D7; spec home-page «Hero ring in 3D»,
// «Hero ring gestures»). Без WebGL: тест-рендерер будує сцену three.js і сам
// крутить `useFrame`. Картинки в jsdom не вантажаться, тож `useTexture`
// замокано; фільми — з фікстури через `loadHomeHero`, як у PosterRing.test.
vi.mock('@react-three/drei', () => ({
    PerformanceMonitor: () => null,
    PerspectiveCamera: () => null,
    useCursor: vi.fn(),
    useTexture: Object.assign(vi.fn(), { preload: vi.fn() })
}));
vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

let items: HeroItem[];
let textures: Map<string, Texture>;
// Адреси, що «досі вантажаться».
let pending: Map<string, Promise<Texture>>;

const urlOf = (item: HeroItem) => tmdbTextureUrl('poster', item.posterPath!, 342);

function textureOf(url: string) {
    if (!textures.has(url)) {
        textures.set(url, Object.assign(new Texture(), { name: url }));
    }

    return textures.get(url)!;
}

beforeAll(async () => {
    items = await loadHomeHero({ locale: 'en' });
});

beforeEach(() => {
    textures = new Map();
    pending = new Map();
    vi.mocked(useTexture.preload).mockReset();
    vi.mocked(useTexture).mockReset().mockImplementation(((input: string | string[]) => {
        if (Array.isArray(input)) {
            return input.map(textureOf);
        }

        const waiting = pending.get(input);

        return waiting ? use(waiting) : textureOf(input);
    }) as never);
});

// Прохання про кадр: під reduced motion сам по собі він не прийде.
const invalidate = vi.fn();

function InvalidateProbe() {
    const set = useThree(state => state.set);

    useLayoutEffect(() => {
        set({ invalidate });
    }, [ set ]);

    return null;
}

async function renderRing(initial: Partial<RingPostersProps> = {}, reducedMotion = false) {
    const scene: SceneContextValue = { frameloop: 'always', reducedMotion, onReady: vi.fn(), onFail: vi.fn() };
    const onMove = vi.fn();
    const onOpen = vi.fn();
    let props: RingPostersProps = { items, position: 0, offset: 0, dragging: false, size: RING_DESKTOP, onMove, onOpen, ...initial };

    const element = () => (
        <SceneContext value={ scene }>
            <InvalidateProbe />
            <RingPosters { ...props } />
        </SceneContext>
    );
    const renderer = await ReactThreeTestRenderer.create(element());

    const named = (name: string) => {
        const [ found ] = renderer.scene.findAll(node => node.instance.name === name);

        expect(found, `у сцені є «${ name }»`).toBeDefined();

        return found!;
    };

    return {
        renderer,
        onMove,
        onOpen,
        named,
        update: async (next: Partial<RingPostersProps>) => {
            props = { ...props, ...next };
            await renderer.update(element());
        },
        // Кути груп у градусах.
        turn: () => MathUtils.radToDeg((named('ring').instance as Object3D).rotation.y),
        sway: () => MathUtils.radToDeg((named('sway').instance as Object3D).rotation.y),
        tilt: () => MathUtils.radToDeg((named('sway').instance as Object3D).rotation.x),
        advance: (seconds: number, fps = 60) => renderer.advanceFrames(Math.round(seconds * fps), 1 / fps),
        // Група слота й те, що на ній видно: постер або темна площина.
        slot: (index: number) => named(`slot-${ index }`).instance as Object3D,
        poster: (index: number) => {
            const visible = named(`slot-${ index }`).findAll(node => node.instance.name === 'poster' && node.instance.visible);

            expect(visible, `у слоті ${ index } одна видима площина`).toHaveLength(1);

            return visible[ 0 ]!.instance as unknown as Mesh<never, MeshLambertMaterial>;
        },
        frame: (index: number) => {
            const [ frame ] = named(`slot-${ index }`).findAll(node => node.instance.name === 'frame');

            return (frame!.instance as unknown as Mesh<never, MeshBasicMaterial>).material;
        }
    };
}

const SLOTS = Array.from({ length: RING_SLOTS }, (_, slot) => slot);

describe('posters', () => {
    test('ten posters stand where the flat ring has them', async () => {
        const { slot } = await renderRing();

        for (const index of SLOTS) {
            const { x, z, angle } = ringPosition(index, RING_SLOTS, RING_DESKTOP.radius);

            expect(slot(index).position.x).toBeCloseTo(x);
            expect(slot(index).position.y).toBeCloseTo(0);
            expect(slot(index).position.z).toBeCloseTo(z);
            expect(slot(index).rotation.y).toBeCloseTo(angle);
        }
    });

    test('of the size of the flat ones', async () => {
        const { poster } = await renderRing();
        const { geometry } = poster(0) as unknown as Mesh;

        geometry.computeBoundingBox();

        const { min, max } = geometry.boundingBox!;

        expect([ min.x, max.x, min.y, max.y ]).toEqual([
            expect.closeTo(-0.75), expect.closeTo(0.75), expect.closeTo(-1.125), expect.closeTo(1.125)
        ]);

        // Картинка лягає на весь постер, від краю до краю.
        const uv = geometry.getAttribute('uv');
        const us = Array.from({ length: uv.count }, (_, index) => uv.getX(index));
        const vs = Array.from({ length: uv.count }, (_, index) => uv.getY(index));

        expect([ Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs) ]).toEqual([
            expect.closeTo(0), expect.closeTo(1), expect.closeTo(0), expect.closeTo(1)
        ]);
    });

    test.each([ 0, 3, -1, 23 ])('position %i: the movies of ringSlots', async position => {
        const { poster } = await renderRing({ position });

        expect(SLOTS.map(index => poster(index).material.map?.name)).toEqual(ringSlots(position, items.length).map(index => urlOf(items[ index ]!)));
    });

    test('a movie without a poster — a dark surface', async () => {
        const [ first, ...rest ] = items;
        const { poster } = await renderRing({ items: [ { ...first!, posterPath: null }, ...rest ] });

        expect(poster(0).material.map).toBeNull();
        expect(poster(0).material.color.getHexString()).toBe('16161d');
        expect(poster(1).material.map).not.toBeNull();
    });
});

describe('textures', () => {
    test('the first ten hold the scene back; the rest are not asked for', async () => {
        await renderRing();

        const first = ringSlots(0, items.length).map(index => urlOf(items[ index ]!));

        expect(useTexture).toHaveBeenCalledWith(first);
        expect(useTexture.preload).not.toHaveBeenCalled();
    });

    test('a new poster still loading is dark and does not hide the rest', async () => {
        const { update, poster } = await renderRing();
        // Крок уперед міняє один слот — позаду кільця.
        const url = urlOf(items[ 6 ]!);
        let finish!: (texture: Texture) => void;

        pending.set(url, new Promise(resolve => {
            finish = resolve;
        }));
        await update({ position: 1 });

        expect(poster(6).material.map).toBeNull();

        for (const index of SLOTS.filter(slot => slot !== 6)) {
            expect(poster(index).material.map).not.toBeNull();
        }

        await ReactThreeTestRenderer.act(async () => {
            finish(textureOf(url));
        });

        expect(poster(6).material.map?.name).toBe(url);
    });

    test('after a step the movies just outside the ring load ahead', async () => {
        const { update } = await renderRing();

        await update({ position: 1 });

        const asked = vi.mocked(useTexture.preload).mock.calls.map(([ url ]) => url);

        expect(asked).toEqual([ urlOf(items[ 16 ]!), urlOf(items[ 7 ]!) ]);
    });
});

describe('turn', () => {
    test.each([ 1, 3, -2 ])('to position %i: −36° a step, there in two seconds', async position => {
        const { update, advance, turn } = await renderRing();

        await update({ position });
        await advance(2);

        expect(Math.abs(turn() + 36 * position)).toBeLessThan(0.5);
    });

    test('is on its way after a tenth of a second', async () => {
        const { update, advance, turn } = await renderRing();

        await update({ position: 1 });
        await advance(0.1);

        expect(turn()).toBeLessThan(-3);
        expect(turn()).toBeGreaterThan(-33);
    });

    // Кадрів за секунду буває різно: скільки пройти, вирішує час, а не кадр.
    test('30 and 120 frames a second: the same angle at the same moment', async () => {
        const slow = await renderRing();
        const fast = await renderRing();

        await slow.update({ position: 1 });
        await fast.update({ position: 1 });
        await slow.advance(0.3, 30);
        await fast.advance(0.3, 120);

        expect(slow.turn()).toBeLessThan(-3);
        expect(Math.abs(slow.turn() - fast.turn())).toBeLessThan(0.1);
    });

    test('from the last movie on to the first one, not back through the list', async () => {
        const { update, advance, turn } = await renderRing();

        await update({ position: 19 });
        await advance(4);
        await update({ position: 20 });
        await advance(0.1);

        expect(turn()).toBeLessThan(-36 * 19);
        expect(turn()).toBeGreaterThan(-36 * 20);
    });

    test('while dragged, the ring is under the finger in the same frame', async () => {
        const { update, advance, turn } = await renderRing();

        await update({ offset: 0.4, dragging: true });
        await advance(1 / 60);

        expect(turn()).toBeCloseTo(-14.4);

        // Крок під час перетягування: позиція +1, частка −1 — кут безперервний.
        await update({ position: 1, offset: -0.4 });
        await advance(1 / 60);

        expect(turn()).toBeCloseTo(-21.6);
    });

    test('released, it goes to the nearest movie smoothly', async () => {
        const { update, advance, turn } = await renderRing();

        await update({ offset: 0.4, dragging: true });
        await advance(1 / 60);
        await update({ offset: 0, dragging: false });
        await advance(1 / 60);

        expect(turn()).toBeLessThan(-10);

        await advance(2);

        expect(Math.abs(turn())).toBeLessThan(0.5);
    });
});

describe('sway', () => {
    test('between 5° and −5°, there and back in twelve seconds, tilted by 8°', async () => {
        const { advance, sway, tilt } = await renderRing();
        const seen: number[] = [];

        for (let step = 0; step < 24; step++) {
            await advance(0.5);
            seen.push(sway());
        }

        expect(tilt()).toBeCloseTo(8);
        expect(Math.max(...seen)).toBeCloseTo(5, 1);
        expect(Math.min(...seen)).toBeCloseTo(-5, 1);
        expect(Math.max(...seen.map(Math.abs))).toBeLessThanOrEqual(5.001);
        // Через пів періоду — на іншому краї, через період — знову на початку.
        expect(sway()).toBeCloseTo(-seen[ 11 ]!, 1);
    });

    // Плоске кільце хитається вже давно: з нуля сцена на мить показала б два кільця.
    test('goes on from the moment the flat ring is at', async () => {
        const flat = await renderRing();
        const scene = await renderRing({ swayStart: () => 4 });

        await flat.advance(4.5);
        await scene.advance(0.5);

        expect(scene.sway()).toBeCloseTo(flat.sway());
        expect(scene.sway()).toBeLessThan(0);
    });

    test('the turn does not change it', async () => {
        const still = await renderRing();
        const turning = await renderRing();

        await turning.update({ position: 3 });
        await still.advance(1);
        await turning.advance(1);

        expect(still.sway()).not.toBeCloseTo(0);
        expect(turning.sway()).toBeCloseTo(still.sway());
    });
});

describe('light', () => {
    // «Projector light»: лампа праворуч згори, промінь — на передній постер.
    test('one warm spot light from the upper right, aimed at the front poster', async () => {
        const { renderer } = await renderRing();
        const lights = renderer.scene.findAllByType('SpotLight');

        expect(lights).toHaveLength(1);

        const light = lights[ 0 ]!.instance as unknown as SpotLight;
        const { width, height, radius } = RING_DESKTOP;

        expect(light.color.getHexString()).toBe('ffe2a0');
        expect(light.position.x).toBeGreaterThan(width);
        expect(light.position.y).toBeGreaterThan(height);
        expect(light.position.z).toBeGreaterThan(radius);

        // `target` поза сценою three.js не оновлює: промінь лишився б у центрі.
        const root = renderer.scene.instance as unknown as Object3D;
        let target: Object3D | null = light.target;

        while (target && target !== root) {
            target = target.parent;
        }

        expect(target, 'target — у дереві сцени').toBe(root);

        const aim = light.target.getWorldPosition(new Vector3());

        expect(aim.x).toBeCloseTo(0);
        expect(aim.z).toBeCloseTo(radius);

        // Тіней немає, тож постери позаду переднього захищає лише дальність.
        const distanceTo = (slot: number) => {
            const { x, z } = ringPosition(slot, RING_SLOTS, radius);

            return light.position.distanceTo(new Vector3(x, 0, z));
        };

        expect(distanceTo(0)).toBeLessThan(light.distance);
        expect(distanceTo(4)).toBeGreaterThan(0.95 * light.distance);
        expect(distanceTo(5)).toBeGreaterThan(light.distance);
    });

    test('stands still while the ring turns: posters drive into the beam', async () => {
        const { renderer, named } = await renderRing();
        const [ light ] = renderer.scene.findAllByType('SpotLight');
        const { target } = light!.instance as unknown as SpotLight;
        const ring = named('sway').instance as Object3D;

        for (const object of [ light!.instance as Object3D, target ]) {
            object.traverseAncestors(parent => {
                expect(parent).not.toBe(ring);
            });
        }
    });
});

describe('click', () => {
    async function click(slot: number, props: Partial<RingPostersProps> = {}) {
        const ring = await renderRing(props);
        const stopPropagation = vi.fn();

        // Клік приймає група слота: до неї спливає подія з постера й рамки.
        await ring.renderer.fireEvent(ring.named(`slot-${ slot }`), 'click', { stopPropagation });

        return { ...ring, stopPropagation };
    }

    test.each([
        [ 'on the right — the next movie', 1, 0, 1 ],
        [ 'on the left — the previous one', 9, 0, -1 ],
        [ 'three steps away — three movies at once', 3, 0, 3 ],
        [ 'on the right of the last movie', 0, 19, 1 ]
    ])('a poster %s', async (_, slot, position, delta) => {
        const { onMove, onOpen } = await click(slot, { position });

        expect(onMove).toHaveBeenCalledExactlyOnceWith(delta);
        expect(onOpen).not.toHaveBeenCalled();
    });

    test.each([ [ 0, 0 ], [ 3, 13 ] ])('the front poster (slot %i at %i) opens the movie', async (slot, position) => {
        const { onMove, onOpen } = await click(slot, { position });

        expect(onOpen).toHaveBeenCalledOnce();
        expect(onMove).not.toHaveBeenCalled();
    });

    // Промінь від курсора пробиває кільце наскрізь.
    test('the poster behind does not get the click', async () => {
        const { stopPropagation } = await click(1);

        expect(stopPropagation).toHaveBeenCalledOnce();
    });
});

describe('reduced motion', () => {
    test('the current movie is in front in one frame, nothing sways', async () => {
        const { update, advance, turn, sway, tilt } = await renderRing({}, true);

        await update({ position: 1 });
        await advance(1 / 60);

        expect(turn()).toBeCloseTo(-36);

        await advance(3);

        expect(turn()).toBeCloseTo(-36);
        expect(sway()).toBe(0);
        expect(tilt()).toBe(0);
    });

    // Кадри тут — лише на прохання, а кут кільця React не бачить.
    test('asks for a frame when the ring has to move', async () => {
        const { update } = await renderRing({}, true);

        invalidate.mockClear();
        await update({ offset: 0.3, dragging: true });

        expect(invalidate).toHaveBeenCalled();
    });
});

describe('frame', () => {
    test('around the front poster only', async () => {
        const { renderer, frame } = await renderRing();

        await renderer.advanceFrames(1, 1 / 60);

        expect(frame(0).color.getHexString()).toBe('f5b301');
        expect(SLOTS.map(index => Number(frame(index).opacity.toFixed(3)))).toEqual([ 1, 0, 0, 0, 0, 0, 0, 0, 0, 0 ]);
    });

    test('halfway through a step — around both posters, at half strength', async () => {
        const { renderer, update, frame } = await renderRing();

        await update({ offset: 0.5, dragging: true });
        await renderer.advanceFrames(1, 1 / 60);

        expect(frame(0).opacity).toBeCloseTo(0.5);
        expect(frame(1).opacity).toBeCloseTo(0.5);
        expect(frame(2).opacity).toBeCloseTo(0);
    });
});
