import { describe, expect, test } from 'vitest';

import { mod } from './mod';

describe('mod', () => {
    test.each([
        [ 0, 5, 0 ],
        [ 4, 5, 4 ],
        [ 5, 5, 0 ],
        [ 12, 5, 2 ]
    ])('%i mod %i is %i', (n, m, result) => {
        expect(mod(n, m)).toBe(result);
    });

    // `%` дав би −1, −5 → −0: індексом масиву таке не буває.
    test.each([
        [ -1, 5, 4 ],
        [ -5, 5, 0 ],
        [ -6, 5, 4 ],
        [ -1, 1, 0 ]
    ])('a negative number: %i mod %i is %i', (n, m, result) => {
        expect(mod(n, m)).toBe(result);
    });
});
