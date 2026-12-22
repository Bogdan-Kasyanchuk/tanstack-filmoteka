import { describe, expect, test } from 'vitest';

import { ringDragStep } from './ringDragStep';

// gallery-viewer-and-crew, D5: перетягування в пікселях → цілі фото й залишок.

const WIDTH = 160;

describe('ringDragStep', () => {
    test.each([
        // зсув у фото (ліворуч — мінус), кроки, залишок
        [ 0, 0, 0 ],
        [ -0.4, 0, 0.4 ],
        [ 0.4, 0, -0.4 ],
        [ -0.5, 1, -0.5 ],
        [ 0.5, -1, 0.5 ],
        [ -1, 1, 0 ],
        [ 1, -1, 0 ],
        [ -2.6, 3, -0.4 ],
        [ 2.6, -3, 0.4 ]
    ])('%f of a photo → %i steps and %f left', (photos, steps, rest) => {
        const result = ringDragStep(photos * WIDTH, WIDTH);

        // `toBe` розрізняє 0 і −0: «−0» потрапив би в кут і в порівняння.
        expect(result.steps).toBe(steps);
        expect(result.rest).toBeCloseTo(rest);
        expect(result.steps + result.rest).toBeCloseTo(-photos);
    });
});
