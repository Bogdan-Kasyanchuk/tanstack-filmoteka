import { describe, expect, test } from 'vitest';

import { paginationItems } from './pagination';

// Requirement Pagination (specs/ui-kit; app-shell-design-system, D9).
// 7 слотів — desktop, 5 — mobile; `'ellipsis'` — «…».

const E = 'ellipsis';

describe('7 slots (desktop)', () => {
    test.each([
        [ 1, [ 1, 2, 3, 4, 5, E, 65 ] ],
        [ 4, [ 1, 2, 3, 4, 5, E, 65 ] ],
        [ 5, [ 1, E, 4, 5, 6, E, 65 ] ],
        [ 30, [ 1, E, 29, 30, 31, E, 65 ] ],
        [ 62, [ 1, E, 61, 62, 63, 64, 65 ] ],
        [ 65, [ 1, E, 61, 62, 63, 64, 65 ] ]
    ])('page %i of 65', (current, expected) => {
        expect(paginationItems(current, 65, 7)).toEqual(expected);
    });
});

describe('5 slots (mobile)', () => {
    test.each([
        [ 1, [ 1, 2, 3, E, 65 ] ],
        [ 3, [ 1, E, 3, E, 65 ] ],
        [ 30, [ 1, E, 30, E, 65 ] ],
        [ 65, [ 1, E, 63, 64, 65 ] ]
    ])('page %i of 65', (current, expected) => {
        expect(paginationItems(current, 65, 5)).toEqual(expected);
    });
});

describe('few pages', () => {
    test.each([ 5, 7 ] as const)('total <= %i slots: every page, no ellipsis', slots => {
        expect(paginationItems(2, 4, slots)).toEqual([ 1, 2, 3, 4 ]);
        expect(paginationItems(3, slots, slots)).toEqual(Array.from({ length: slots }, (_, index) => index + 1));
    });

    test('a single page', () => {
        expect(paginationItems(1, 1, 7)).toEqual([ 1 ]);
        expect(paginationItems(1, 1, 5)).toEqual([ 1 ]);
    });
});

describe('invariants for every page', () => {
    const cases = [ 5, 7 ].flatMap(slots => [ 6, 8, 9, 12, 65, 500 ].flatMap(total => (
        Array.from({ length: total }, (_, index) => [ slots as 5 | 7, total, index + 1 ] as const)
    )));

    test.each(cases)('%i slots, %i pages, page %i', (slots, total, current) => {
        const items = paginationItems(current, total, slots);

        expect(items.length).toBeLessThanOrEqual(slots);
        expect(items[ 0 ]).toBe(1);
        expect(items.at(-1)).toBe(total);
        expect(items).toContain(current);

        const pages = items.filter(item => item !== E);

        // Номери зростають, «…» не стоїть поруч з іншим «…» і ховає хоча б одну сторінку.
        for (let index = 1; index < items.length; index++) {
            expect(items[ index ] === E && items[ index - 1 ] === E).toBe(false);
        }

        expect(pages).toEqual([ ...pages ].sort((a, b) => a - b));

        items.forEach((item, index) => {
            if (item === E) {
                const before = items[ index - 1 ] as number;
                const after = items[ index + 1 ] as number;

                expect(after - before).toBeGreaterThan(1);
            }
        });
    });
});
