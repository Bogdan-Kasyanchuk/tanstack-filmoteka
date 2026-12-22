import { describe, expect, test } from 'vitest';

import { mod } from '@/lib/mod';

import { RING_DESKTOP, RING_MOBILE, cameraFov, frameOpacity, ringPosition, ringStepWidth, slotDelta } from './ringGeometry';
import { RING_SLOTS, ringSlots } from './ringSlots';

// Геометрія 3D-кільця hero (3d-home-poster-ring, D2, D7): та сама, що в
// CSS-кільці. Одиниця сцени — 100 px.

describe('cameraFov', () => {
    test.each([
        [ 'mobile', RING_MOBILE, 324 ],
        [ 'desktop', RING_DESKTOP, 504 ]
    ])('%s: one unit of the plane z = 0 is 100 px', (_, ring, height) => {
        const fov = cameraFov(height, ring.perspective);
        const visibleHeight = 2 * ring.perspective * Math.tan((fov * Math.PI) / 360);

        expect(visibleHeight * 100).toBeCloseTo(height);
    });

    test('a taller canvas sees more, not bigger', () => {
        expect(cameraFov(504, RING_DESKTOP.perspective)).toBeGreaterThan(cameraFov(324, RING_DESKTOP.perspective));
    });
});

describe('ringStepWidth', () => {
    // Скільки проходить на екрані передній постер за крок 36°.
    test('307 px from md, 179 px on mobile', () => {
        expect(ringStepWidth(RING_DESKTOP, 10)).toBeCloseTo(307, 0);
        expect(ringStepWidth(RING_MOBILE, 10)).toBeCloseTo(179, 0);
    });
});

const SLOTS = Array.from({ length: RING_SLOTS }, (_, slot) => slot);

describe('ringPosition', () => {
    const RADIUS = 3.6;

    test('slot 0 stands in front, face to the viewer', () => {
        const { x, z, angle } = ringPosition(0, RING_SLOTS, RADIUS);

        expect(x).toBeCloseTo(0);
        expect(z).toBeCloseTo(RADIUS);
        expect(angle).toBeCloseTo(0);
    });

    test('a quarter of the circle is on the right, half — behind', () => {
        const right = ringPosition(1, 4, RADIUS);
        const behind = ringPosition(2, 4, RADIUS);

        expect(right.x).toBeCloseTo(RADIUS);
        expect(right.z).toBeCloseTo(0);
        expect(right.angle).toBeCloseTo(Math.PI / 2);
        expect(behind.x).toBeCloseTo(0);
        expect(behind.z).toBeCloseTo(-RADIUS);
    });

    test('every slot is at the radius, a tenth of the circle from the previous one', () => {
        for (const slot of SLOTS) {
            const { x, z, angle } = ringPosition(slot, RING_SLOTS, RADIUS);

            expect(Math.hypot(x, z)).toBeCloseTo(RADIUS);
            expect(angle).toBeCloseTo((slot * 2 * Math.PI) / 10);
        }
    });
});

describe('frameOpacity', () => {
    const STEP = Math.PI / 5;

    test.each([
        [ 'in front', 0, 1 ],
        [ 'half a step away', -STEP / 2, 0.5 ],
        [ 'a step away', STEP, 0 ],
        [ 'behind', Math.PI, 0 ],
        // Кільце крутиться необмежено, тож кут буває й за повним колом.
        [ 'in front after two turns back', -4 * Math.PI, 1 ],
        [ 'half a step before a full turn', 2 * Math.PI - STEP / 2, 0.5 ]
    ])('%s', (_, angle, opacity) => {
        expect(frameOpacity(angle, RING_SLOTS)).toBeCloseTo(opacity);
    });
});

describe('slotDelta', () => {
    test('0 — the front poster, 1 — the next one, −1 — the previous one', () => {
        expect(slotDelta(0, 0, RING_SLOTS)).toBe(0);
        expect(slotDelta(1, 0, RING_SLOTS)).toBe(1);
        expect(slotDelta(9, 0, RING_SLOTS)).toBe(-1);
    });

    test('ten slots: from four back to five ahead', () => {
        expect(SLOTS.map(slot => slotDelta(slot, 0, RING_SLOTS))).toEqual([ 0, 1, 2, 3, 4, 5, -4, -3, -2, -1 ]);
    });

    // Позиція каруселі необмежена: назад з першого фільму — −1, після кола — 20.
    test.each([
        [ -1, 9 ],
        [ -13, 7 ],
        [ 20, 0 ],
        [ 47, 7 ]
    ])('position %i: slot %i is in front', (position, front) => {
        expect(slotDelta(front, position, RING_SLOTS)).toBe(0);
        expect(slotDelta((front + 1) % RING_SLOTS, position, RING_SLOTS)).toBe(1);
        expect(slotDelta((front + 9) % RING_SLOTS, position, RING_SLOTS)).toBe(-1);
    });

    // Клік по постеру мусить вивести наперед саме той фільм, який на ньому видно.
    test.each([
        [ 'twenty movies', 20 ],
        [ 'six movies', 6 ],
        [ 'three movies', 3 ]
    ])('%s: a step by slotDelta brings the movie of that slot to the front', (_, total) => {
        for (const position of [ -21, -1, 0, 7, 19, 20, 47 ]) {
            const slots = ringSlots(position, total);

            slots.forEach((movieIndex, slot) => {
                expect(mod(position + slotDelta(slot, position, slots.length), total)).toBe(movieIndex);
            });
        }
    });
});
