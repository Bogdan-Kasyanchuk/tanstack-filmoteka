import { describe, expect, test } from 'vitest';

import { RING_SLOTS, ringSlots } from './ringSlots';

// CSS-кільце hero (page-home, D3): 10 слотів по 36° над 20 фільмами. Слот k
// показує той фільм з вікна [position − 4, position + 5], чия позиція дає
// залишок k. Передній слот — завжди поточний фільм.

describe('ringSlots', () => {
    test('ten slots', () => {
        expect(RING_SLOTS).toBe(10);
        expect(ringSlots(0, 20)).toHaveLength(10);
    });

    test('at the start: slots 0–5 are movies 0–5, slots 6–9 are the last four', () => {
        expect(ringSlots(0, 20)).toEqual([ 0, 1, 2, 3, 4, 5, 16, 17, 18, 19 ]);
    });

    test('a step back from the start puts the last movie into slot 9, which is now in front', () => {
        const slots = ringSlots(-1, 20);

        expect(slots[ 9 ]).toBe(19);
        expect(slots[ 0 ]).toBe(0);
        expect(slots[ 5 ]).toBe(15);
    });

    test('a position past the end wraps around', () => {
        const slots = ringSlots(23, 20);

        expect(slots[ 3 ]).toBe(3);
        expect(slots).toEqual([ 0, 1, 2, 3, 4, 5, 6, 7, 8, 19 ]);
    });

    // Слот, що міняє фільм за крок, стоїть позаду кільця: при кроці вперед
    // змінюється рівно один слот — протилежний передньому.
    test('one step forward changes only the slot behind the ring', () => {
        const before = ringSlots(7, 20);
        const after = ringSlots(8, 20);
        const changed = before.flatMap((movie, slot) => (movie === after[ slot ] ? [] : [ slot ]));

        expect(changed).toEqual([ 3 ]);
        expect(after[ 8 % 10 ]).toBe(8);
    });

    test('fewer movies than slots: a slot per movie, each movie once', () => {
        const slots = ringSlots(0, 6);

        expect(slots).toHaveLength(6);
        expect([ ...slots ].sort((a, b) => a - b)).toEqual([ 0, 1, 2, 3, 4, 5 ]);
        expect(slots[ 0 ]).toBe(0);
    });

    test('the front slot is the current movie for any position', () => {
        for (const position of [ -21, -1, 0, 9, 10, 19, 20, 47 ]) {
            const slots = ringSlots(position, 20);
            const front = ((position % 10) + 10) % 10;

            expect(slots[ front ]).toBe(((position % 20) + 20) % 20);
        }
    });

    test('no movies — no slots', () => {
        expect(ringSlots(0, 0)).toEqual([]);
    });
});
