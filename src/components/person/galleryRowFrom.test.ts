import { describe, expect, test } from 'vitest';

import { galleryRowFrom } from './galleryRowFrom';

// spec «Photo gallery»: таблиця меж 3 / 5 / 6 / 8; page-person, D5.

describe('galleryRowFrom', () => {
    test.each([
        [ 2, 'base' ],
        [ 3, 'base' ],
        [ 4, 'md' ],
        [ 5, 'md' ],
        [ 6, 'lg' ],
        [ 7, 'xl' ],
        [ 8, 'xl' ],
        [ 9, null ],
        [ 21, null ]
    ])('%i photos: a row from %s', (count, from) => {
        expect(galleryRowFrom(count)).toBe(from);
    });
});
