import ReactThreeTestRenderer from '@react-three/test-renderer';
import type { ReactElement, ReactNode } from 'react';
import { type InstancedMesh, Matrix4, Ray, Vector3 } from 'three';
import { beforeAll, describe, expect, test, vi } from 'vitest';

import { SceneContext, type SceneContextValue } from '@/components/scene/sceneContext';
import { loadPerson } from '@/tmdb/person.server';

import { type CareerMap, type CareerStar, careerMap } from './careerMapLayout';
import { CareerStars } from './CareerMapScene';
import { filmographyGroups } from './filmographyGroups';
import StarTooltip from './StarTooltip';

// spec person-page «Career map», «Career map gestures»; 3d-person-constellation,
// D4, D7. Без WebGL: вміст `Html` лежить у `userData`, лінію й камеру пропущено.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));
vi.mock('@react-three/drei', () => ({
    Html: (props: { children: ReactNode, position?: [ number, number, number ] }) => (
        <group
            name="html"
            position={ props.position }
            userData={ { content: props.children } }
        />
    ),
    Line: () => null,
    OrbitControls: () => null,
    useCursor: () => undefined
}));

const WIDTH = 1240;
const HEIGHT = 400;

let acting: CareerMap;
let production: CareerMap;

beforeAll(async () => {
    const groups = filmographyGroups(await loadPerson({ id: 17288, locale: 'en' }));

    acting = careerMap(groups[ 0 ]!.credits)!;
    production = careerMap(groups[ 1 ]!.credits)!;
});

function worldOf(star: CareerStar) {
    return new Vector3((star.x - 0.5) * (WIDTH / HEIGHT), 0.5 - star.y, star.z);
}

async function renderStars() {
    const onOpen = vi.fn();
    const scene: SceneContextValue = { frameloop: 'demand', reducedMotion: false, onReady: vi.fn(), onFail: vi.fn() };
    const ui = (map: CareerMap) => (
        <SceneContext value={ scene }>
            <CareerStars
                map={ map }
                onOpen={ onOpen }
            />
        </SceneContext>
    );
    const renderer = await ReactThreeTestRenderer.create(ui(acting), { width: WIDTH, height: HEIGHT });
    const layer = (name: string) => renderer.scene.findByProps({ name });
    const mesh = (name: string) => layer(name).instance as unknown as InstancedMesh;

    // Промінь прямо на `aim`, а зачепило всі `hit`.
    const pointer = (aim: CareerStar, hit: CareerStar[] = [ aim ]) => ({
        ray: new Ray(worldOf(aim).setZ(5), new Vector3(0, 0, -1)),
        intersections: hit.map(star => ({ instanceId: acting.stars.indexOf(star) })),
        stopPropagation: vi.fn(),
        buttons: 0,
        delta: 0
    });

    return {
        onOpen,
        mesh,
        show: (map: CareerMap) => renderer.update(ui(map)),
        hover: (aim: CareerStar, hit?: CareerStar[], extra: object = {}) =>
            renderer.fireEvent(layer('hit'), 'pointerMove', { ...pointer(aim, hit), pointerType: 'mouse', ...extra }),
        leave: () => renderer.fireEvent(layer('hit'), 'pointerOut', { pointerType: 'mouse' }),
        // Тип вказівника — лише в `pointerdown`: у `click` його дають не всі браузери.
        click: async (aim: CareerStar, pointerType: 'mouse' | 'touch', delta = 0) => {
            await renderer.fireEvent(layer('hit'), 'pointerDown', { ...pointer(aim), pointerType });
            await renderer.fireEvent(layer('hit'), 'click', { ...pointer(aim), delta });
        },
        miss: () => renderer.fireEvent(layer('hit'), 'pointerMissed'),
        // Підказка, яку зараз видно.
        tooltip: () => renderer.scene
            .findAll(node => node.props.name === 'html')
            .flatMap(node => [ node.props.userData.content ].flat() as ReactElement<Parameters<typeof StarTooltip>[ 0 ]>[])
            .find(content => content.type === StarTooltip)?.props
    };
}

describe('stars', () => {
    test('every layer has an instance per star', async () => {
        const { mesh } = await renderStars();

        for (const name of [ 'core', 'halo', 'hit' ]) {
            expect(mesh(name).count).toBe(75);
        }
    });

    test('a star is at its place and of its size in pixels', async () => {
        const { mesh } = await renderStars();
        const [ first ] = acting.stars;
        const sizes = { core: first!.radius, halo: first!.radius + 4, hit: 12 };

        for (const [ name, radius ] of Object.entries(sizes)) {
            const matrix = new Matrix4();

            mesh(name).getMatrixAt(0, matrix);

            expect(new Vector3().setFromMatrixPosition(matrix).distanceTo(worldOf(first!))).toBeLessThan(1e-6);
            expect(new Vector3().setFromMatrixScale(matrix).x * HEIGHT).toBeCloseTo(radius, 4);
        }
    });

    test('another department: its stars, and the ray finds them', async () => {
        const { mesh, show } = await renderStars();

        await show(production);

        const hit = mesh('hit');
        const matrix = new Matrix4();
        const last = production.stars.at(-1)!;

        expect(hit.count).toBe(11);
        hit.getMatrixAt(10, matrix);
        expect(new Vector3().setFromMatrixPosition(matrix).distanceTo(worldOf(last))).toBeLessThan(1e-6);
        expect(hit.boundingSphere!.containsPoint(worldOf(last))).toBe(true);
    });

    // Стільки ж зірок — той самий меш: без `computeBoundingSphere()` лишилася б
    // стара сфера, і промінь повз неї не йшов би далі.
    test('the same number of stars elsewhere: the ray still finds them', async () => {
        const { mesh, show } = await renderStars();
        const moved = { ...acting, stars: acting.stars.map(star => ({ ...star, x: star.x + 5 })) };

        await show(moved);

        expect(mesh('hit').boundingSphere!.containsPoint(worldOf(moved.stars[ 0 ]!))).toBe(true);
    });
});

describe('mouse', () => {
    test('over a star — its tooltip, away — none', async () => {
        const { hover, leave, tooltip } = await renderStars();
        const star = acting.stars[ 20 ]!;

        expect(tooltip()).toBeUndefined();

        await hover(star);

        expect(tooltip()).toMatchObject({ credit: star.credit, panelWidth: WIDTH });
        expect(tooltip()!.onOpen).toBeUndefined();

        await leave();

        expect(tooltip()).toBeUndefined();
    });

    test('several stars under the cursor — the closest to the ray', async () => {
        const { hover, tooltip } = await renderStars();
        const [ far, aim, other ] = [ acting.stars[ 3 ]!, acting.stars[ 30 ]!, acting.stars[ 31 ]! ];

        await hover(aim, [ far, other, aim ]);

        expect(tooltip()!.credit).toBe(aim.credit);
    });

    test('no tooltips while the map is dragged', async () => {
        const { hover, tooltip } = await renderStars();

        await hover(acting.stars[ 20 ]!, undefined, { buttons: 1 });

        expect(tooltip()).toBeUndefined();
    });

    test('a click opens the title', async () => {
        const { click, onOpen } = await renderStars();

        await click(acting.stars[ 20 ]!, 'mouse');

        expect(onOpen).toHaveBeenCalledExactlyOnceWith(acting.stars[ 20 ]!.credit);
    });

    test('a drag does not', async () => {
        const { click, onOpen } = await renderStars();

        await click(acting.stars[ 20 ]!, 'mouse', 9);

        expect(onOpen).not.toHaveBeenCalled();
    });
});

describe('finger', () => {
    test('the first tap — the tooltip, the second one opens the title', async () => {
        const { click, onOpen, tooltip } = await renderStars();
        const star = acting.stars[ 20 ]!;

        await click(star, 'touch');

        expect(tooltip()!.credit).toBe(star.credit);
        expect(onOpen).not.toHaveBeenCalled();

        await click(star, 'touch');

        expect(onOpen).toHaveBeenCalledExactlyOnceWith(star.credit);
    });

    test('a tap on another star moves the tooltip', async () => {
        const { click, onOpen, tooltip } = await renderStars();

        await click(acting.stars[ 20 ]!, 'touch');
        await click(acting.stars[ 40 ]!, 'touch');

        expect(tooltip()!.credit).toBe(acting.stars[ 40 ]!.credit);
        expect(onOpen).not.toHaveBeenCalled();
    });

    test('a tap on the tooltip opens the title', async () => {
        const { click, onOpen, tooltip } = await renderStars();

        await click(acting.stars[ 20 ]!, 'touch');
        tooltip()!.onOpen!();

        expect(onOpen).toHaveBeenCalledExactlyOnceWith(acting.stars[ 20 ]!.credit);
    });

    test('a tap past the stars hides the tooltip', async () => {
        const { click, miss, tooltip } = await renderStars();

        await click(acting.stars[ 20 ]!, 'touch');
        await miss();

        expect(tooltip()).toBeUndefined();
    });

    // Перед `click` браузер шле ще й `pointermove` того самого дотику.
    test('a moving finger is not a hover', async () => {
        const { hover, tooltip } = await renderStars();

        await hover(acting.stars[ 20 ]!, undefined, { pointerType: 'touch' });

        expect(tooltip()).toBeUndefined();
    });
});
