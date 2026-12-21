import { describe, expect, test } from 'vitest';

import { leanDelta, leanFrom, tiltFromLean, tiltFromPointer, tiltVars } from './posterTilt';

// Постер 200 × 300 з центром у (200, 250).
const RECT = { left: 100, top: 100, width: 200, height: 300 };

describe('tiltFromPointer', () => {
    test('the centre of the poster — no tilt', () => {
        expect(tiltFromPointer({ x: 200, y: 250 }, RECT)).toEqual({ x: 0, y: 0 });
    });

    test('right and below — positive, left and above — negative', () => {
        expect(tiltFromPointer({ x: 350, y: 325 }, RECT)).toEqual({ x: 0.5, y: 0.25 });
        expect(tiltFromPointer({ x: 50, y: 175 }, RECT)).toEqual({ x: -0.5, y: -0.25 });
    });

    test('farther than the poster height — exactly the limit', () => {
        expect(tiltFromPointer({ x: 1400, y: 900 }, RECT)).toEqual({ x: 1, y: 1 });
        expect(tiltFromPointer({ x: -900, y: -900 }, RECT)).toEqual({ x: -1, y: -1 });
    });
});

describe('leanFrom', () => {
    test('flat on the table — no lean', () => {
        const lean = leanFrom({ beta: 0, gamma: 0 }, 0);

        expect(lean.x).toBeCloseTo(0);
        expect(lean.y).toBeCloseTo(0);
    });

    test('portrait: gamma is x, beta is y', () => {
        expect(leanFrom({ beta: 0, gamma: 20 }, 0).x).toBeCloseTo(20);
        expect(leanFrom({ beta: 0, gamma: -20 }, 0).x).toBeCloseTo(-20);
        expect(leanFrom({ beta: 45, gamma: 0 }, 0).y).toBeCloseTo(45);
    });

    // Біля вертикалі браузер віддає той самий рух як стрибок gamma 89 → −89:
    // пристрій при цьому зрушив на пів градуса.
    test('no jump where gamma flips near the vertical', () => {
        const before = leanFrom({ beta: 89, gamma: 89 }, 0);
        const after = leanFrom({ beta: 91, gamma: -89 }, 0);

        expect(Math.abs(after.x - before.x)).toBeLessThan(0.1);
        expect(Math.abs(after.y - before.y)).toBeLessThan(0.1);
    });

    // Пристрій лежить екраном догори. 90 — його повернули проти годинникової
    // стрілки: правий для користувача край — нижній край пристрою. 270 — навпаки.
    test('landscape: the edge on the user’s right goes down — positive x', () => {
        expect(leanFrom({ beta: 20, gamma: 0 }, 90).x).toBeCloseTo(20);
        expect(leanFrom({ beta: -20, gamma: 0 }, 270).x).toBeCloseTo(20);
        expect(leanFrom({ beta: 20, gamma: 0 }, 270).x).toBeCloseTo(-20);
    });

    test('landscape: raised far edge is positive y, as in portrait', () => {
        expect(leanFrom({ beta: 0, gamma: -30 }, 90).y).toBeCloseTo(30);
        expect(leanFrom({ beta: 0, gamma: 30 }, 270).y).toBeCloseTo(30);
    });
});

describe('leanDelta', () => {
    test('y crosses ±180° by the short way', () => {
        expect(leanDelta({ x: 5, y: -175 }, { x: 2, y: 175 })).toEqual({ x: 3, y: 10 });
        expect(leanDelta({ x: 2, y: 175 }, { x: 5, y: -175 })).toEqual({ x: -3, y: -10 });
    });
});

describe('tiltFromLean', () => {
    test('counts from the neutral position, 20° is the limit', () => {
        expect(tiltFromLean({ x: 10, y: 40 }, { x: 0, y: 45 })).toEqual({ x: 0.5, y: -0.25 });
        expect(tiltFromLean({ x: 20, y: 45 }, { x: 0, y: 45 })).toEqual({ x: 1, y: 0 });
        expect(tiltFromLean({ x: -60, y: 45 }, { x: 0, y: 45 })).toEqual({ x: -1, y: 0 });
    });

    test('crosses ±180° without a jump', () => {
        expect(tiltFromLean({ x: 0, y: -175 }, { x: 0, y: 175 }).y).toBeCloseTo(0.5);
    });
});

describe('tiltVars', () => {
    // CSS: додатний rotateY — дивиться праворуч, від'ємний rotateX — донизу.
    test('the limits are 16° around the vertical and 6° around the horizontal', () => {
        expect(tiltVars({ x: 1, y: 1 })).toEqual({ '--tilt-x': '-6.00deg', '--tilt-y': '16.00deg' });
        expect(tiltVars({ x: -0.5, y: -0.5 })).toEqual({ '--tilt-x': '3.00deg', '--tilt-y': '-8.00deg' });
    });
});
