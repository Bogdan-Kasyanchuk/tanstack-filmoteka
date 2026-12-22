import { Euler, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, test } from 'vitest';

import { cameraFov } from '@/components/home/ringGeometry';

import { FILM_PATH, MAX_DRAG_SPEED, REEL_DESKTOP, REEL_MOBILE, type ReelFrame, type ReelSize, dragVelocity, filmPoints, frameCenter, frameRotation, pointOnPlane } from './reelLayout';

// 3d-404-lost-reel, D3: сцена починається рівно з плоскої версії. Тест рахує
// місце кутів рамки двома незалежними шляхами: матрицями CSS і камерою three.js.

type Box = { width: number, height: number };

const CORNERS = [ [ -1, -1 ], [ 1, -1 ], [ 1, 1 ], [ -1, 1 ] ] as const;
const radians = (degrees: number) => degrees * Math.PI / 180;

// `perspective` на контейнері й `rotateX(a) rotateY(b) rotateZ(c)` на рамці. Осі
// CSS: Y — вниз, Z — до глядача. Повертає пікселі контейнера.
function cssCorner(frame: ReelFrame, box: Box, perspective: number, corner: readonly [ number, number ]) {
    const [ a, b, c ] = frame.rotate.map(radians) as [ number, number, number ];
    const left = frame.side === 'left'
        ? box.width * frame.inset / 100
        : box.width - box.width * frame.inset / 100 - frame.width;

    let [ x, y, z ] = [ corner[ 0 ] * frame.width / 2, corner[ 1 ] * frame.width * 0.75, 0 ];

    // Функції `transform` діють на точку справа наліво.
    [ x, y ] = [ x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c) ];
    [ x, z ] = [ x * Math.cos(b) + z * Math.sin(b), -x * Math.sin(b) + z * Math.cos(b) ];
    [ y, z ] = [ y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a) ];

    const scale = perspective / (perspective - z);
    const fromCenterX = left + frame.width / 2 - box.width / 2 + x;
    const fromCenterY = frame.top + frame.width * 0.75 - box.height / 2 + y;

    return { x: box.width / 2 + fromCenterX * scale, y: box.height / 2 + fromCenterY * scale };
}

function sceneCorner(frame: ReelFrame, box: Box, size: ReelSize, corner: readonly [ number, number ]) {
    const canvas = { width: box.width + 2 * size.margin, height: box.height };
    const camera = new PerspectiveCamera(cameraFov(canvas.height, size.perspective), canvas.width / canvas.height);

    camera.position.z = size.perspective;
    camera.updateMatrixWorld();

    const [ x, y ] = frameCenter(frame, box);
    const point = new Vector3(corner[ 0 ] * frame.width / 200, -corner[ 1 ] * frame.width * 0.75 / 100, 0)
        .applyEuler(new Euler(...frameRotation(frame), 'XYZ'))
        .add(new Vector3(x, y, 0))
        .project(camera);

    return {
        x: (point.x + 1) / 2 * canvas.width - size.margin,
        y: (1 - point.y) / 2 * canvas.height
    };
}

describe('frames', () => {
    test.each([
        { name: 'mobile', size: REEL_MOBILE, perspective: 800, box: { width: 350, height: 610 } },
        { name: 'desktop', size: REEL_DESKTOP, perspective: 1200, box: { width: 1280, height: 760 } }
    ])('$name: every corner is where CSS draws it', ({ size, perspective, box }) => {
        for (const frame of size.frames) {
            for (const corner of CORNERS) {
                const css = cssCorner(frame, box, perspective, corner);
                const scene = sceneCorner(frame, box, size, corner);

                expect(scene.x).toBeCloseTo(css.x, 3);
                expect(scene.y).toBeCloseTo(css.y, 3);
            }
        }
    });
});

describe('film', () => {
    const box = { width: 1280, height: 760 };
    const points = filmPoints(box, 25);
    const step = (index: number) => Math.hypot(points[ index + 1 ]![ 0 ] - points[ index ]![ 0 ], points[ index + 1 ]![ 1 ] - points[ index ]![ 1 ]);

    test('the curve of the boards', () => {
        expect(FILM_PATH).toBe('M -20 420 C 120 200, 260 560, 400 380 C 540 200, 640 140, 740 350 C 840 560, 920 560, 1020 260');
    });

    test('points run from one end of the curve to the other', () => {
        expect(points).toHaveLength(25);
        // −20…1020 з 1000 і 420, 260 з 600 — на контейнері 1280×760, одиниця 100 px.
        expect(points[ 0 ]![ 0 ]).toBeCloseTo(-6.656, 3);
        expect(points[ 0 ]![ 1 ]).toBeCloseTo(-1.52, 3);
        expect(points[ 24 ]![ 0 ]).toBeCloseTo(6.656, 3);
        expect(points[ 24 ]![ 1 ]).toBeCloseTo(0.507, 3);
    });

    test('points are evenly spaced', () => {
        const steps = Array.from({ length: 24 }, (_, index) => step(index));

        expect(Math.min(...steps)).toBeGreaterThan(0.93 * Math.max(...steps));
    });

    test('points lie on the curve', () => {
        // Стик двох дуг, (400, 380): поруч мусить пройти ламана.
        const joint = [ (0.4 - 0.5) * 12.8, (0.5 - 380 / 600) * 7.6 ] as const;
        const nearest = Math.min(...points.map(([ x, y ]) => Math.hypot(x - joint[ 0 ], y - joint[ 1 ])));

        expect(nearest).toBeLessThan(step(0) / 2 + 0.01);
    });
});

describe('dragging', () => {
    const canvas = { width: 1360, height: 760 };

    test.each([ -0.8, 0, 0.8 ])('the point under the pointer at depth %d is where the camera sees it', z => {
        const camera = new PerspectiveCamera(cameraFov(canvas.height, 12), canvas.width / canvas.height);

        camera.position.z = 12;
        camera.updateMatrixWorld();

        const [ x, y ] = pointOnPlane({ x: 1100, y: 90 }, canvas, 12, z);
        const seen = new Vector3(x, y, z).project(camera);

        expect((seen.x + 1) / 2 * canvas.width).toBeCloseTo(1100, 3);
        expect((1 - seen.y) / 2 * canvas.height).toBeCloseTo(90, 3);
    });

    test('the velocity leads to the target and grows with the distance', () => {
        const near = dragVelocity([ 1, 2 ], { x: 0.9, y: 2 });
        const far = dragVelocity([ 1, 2 ], { x: 0, y: 2 });

        expect(near.x).toBeGreaterThan(0);
        expect(near.y).toBeCloseTo(0);
        expect(far.x).toBeCloseTo(10 * near.x);
    });

    test('the velocity is limited and keeps its direction', () => {
        const velocity = dragVelocity([ 30, 40 ], { x: 0, y: 0 });

        expect(Math.hypot(velocity.x, velocity.y)).toBeCloseTo(MAX_DRAG_SPEED);
        expect(velocity.y / velocity.x).toBeCloseTo(4 / 3);
    });
});
