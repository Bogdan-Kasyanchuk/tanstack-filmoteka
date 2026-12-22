import { useTexture } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import ReactThreeTestRenderer from '@react-three/test-renderer';
import { useEffect } from 'react';
import { type BoxGeometry, type Clock, MathUtils, type Mesh, type MeshStandardMaterial, Texture } from 'three';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { tmdbTextureUrl } from '@/lib/tmdbImage';

import { HelloPoster } from './HelloPosterScene';
import { SceneContext, type SceneContextValue } from './sceneContext';

// Hello poster (r3f-foundation, D9; spec scene-3d «Paused when not seen»,
// «Reduced motion»). Без WebGL: тест-рендерер будує сцену three.js і сам крутить
// `useFrame`. Картинки в jsdom не вантажаться, тож `useTexture` замокано.
vi.mock('@react-three/drei', () => ({ useTexture: vi.fn() }));

const FPS = 60;
const DELTA = 1 / FPS;
const PERIOD = 7;

let texture: Texture;
let clock: Clock;

function ClockProbe() {
    const value = useThree(state => state.clock);

    useEffect(() => {
        clock = value;
    }, [ value ]);

    return null;
}

async function renderPoster(reducedMotion = false) {
    const scene: SceneContextValue = { frameloop: 'always', reducedMotion, onReady: vi.fn(), onFail: vi.fn() };
    const renderer = await ReactThreeTestRenderer.create(
        <SceneContext value={ scene }>
            <HelloPoster posterPath="/poster.jpg" />
            <ClockProbe />
        </SceneContext>
    );

    const mesh = () => {
        const [ found ] = renderer.scene.findAllByType('Mesh');

        expect(found, 'у сцені є меш постера').toBeDefined();

        return found!.instance as unknown as Mesh<BoxGeometry, MeshStandardMaterial[]>;
    };

    return {
        renderer,
        mesh,
        angle: () => MathUtils.radToDeg(mesh().rotation.y),
        advance: (seconds: number) => renderer.advanceFrames(Math.round(seconds * FPS), DELTA)
    };
}

// Кут через `time` секунд руху: −16° → 12° → −16° за період.
function expectedAngle(time: number) {
    return MathUtils.lerp(-16, 12, (1 - Math.cos((2 * Math.PI * time) / PERIOD)) / 2);
}

beforeEach(() => {
    texture = new Texture();
    vi.mocked(useTexture).mockReset().mockReturnValue(texture as never);
});

describe('HelloPoster', () => {
    test('a 2 × 3 poster with thickness', async () => {
        const { mesh } = await renderPoster();

        expect(mesh().geometry.parameters).toMatchObject({ width: 2, height: 3, depth: 0.1 });
    });

    test('the poster is on the front face only', async () => {
        const { mesh } = await renderPoster();

        expect(mesh().material).toHaveLength(6);
        // Порядок граней бокса: +x, −x, +y, −y, +z, −z.
        expect(mesh().material.map(material => material.map === texture)).toEqual([ false, false, false, false, true, false ]);
        expect(useTexture).toHaveBeenCalledWith(tmdbTextureUrl('poster', '/poster.jpg', 342));
    });

    test('lit by a spot light', async () => {
        const { renderer } = await renderPoster();

        expect(renderer.scene.findAllByType('SpotLight')).toHaveLength(1);
    });

    test('sways between −16° and 12°', async () => {
        const { advance, angle } = await renderPoster();

        expect(angle()).toBeCloseTo(-16, 1);

        const seen: number[] = [];

        for (let step = 0; step < PERIOD * 4; step++) {
            await advance(0.25);
            seen.push(angle());
        }

        expect(Math.min(...seen)).toBeGreaterThanOrEqual(-16.001);
        expect(Math.max(...seen)).toBeLessThanOrEqual(12.001);
        expect(Math.max(...seen)).toBeCloseTo(12, 1);
        expect(seen.at(-1)).toBeCloseTo(-16, 1);
    });

    // Кожна зміна `frameloop` обнуляє `clock.elapsedTime`: рух від нього після
    // прокрутки назад стрибнув би на початок.
    test('goes on from the same pose when the clock is reset', async () => {
        const { advance, angle } = await renderPoster();

        await advance(2);

        expect(angle()).toBeCloseTo(expectedAngle(2), 1);

        clock.elapsedTime = 0;
        await advance(0.5);

        expect(angle()).toBeCloseTo(expectedAngle(2.5), 1);

        clock.elapsedTime = 1000;
        await advance(0.5);

        expect(angle()).toBeCloseTo(expectedAngle(3), 1);
    });

    test('stands still under reduced motion', async () => {
        const { advance, angle } = await renderPoster(true);
        const start = angle();

        await advance(2);

        expect(angle()).toBe(start);
    });
});
