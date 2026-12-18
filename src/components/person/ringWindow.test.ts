import { describe, expect, test } from 'vitest';

import { ringWindow } from './ringWindow';

// page-person, D6.

const positions = (position: number, total: number) => ringWindow(position, total).map(photo => photo.position);
const indexes = (position: number, total: number) => ringWindow(position, total).map(photo => photo.index);

describe('ringWindow', () => {
    test('11 positions around the current one', () => {
        expect(positions(0, 21)).toEqual([ -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5 ]);
        expect(indexes(0, 21)).toEqual([ 16, 17, 18, 19, 20, 0, 1, 2, 3, 4, 5 ]);
    });

    test('the index goes round, the position does not', () => {
        expect(ringWindow(21, 21)[ 5 ]).toEqual({ position: 21, index: 0 });
        expect(ringWindow(-1, 21)[ 5 ]).toEqual({ position: -1, index: 20 });
    });

    test('a step replaces one position on each side', () => {
        const before = positions(7, 21);
        const after = positions(8, 21);

        expect(before.filter(position => !after.includes(position))).toEqual([ 2 ]);
        expect(after.filter(position => !before.includes(position))).toEqual([ 13 ]);
    });

    test('fewer photos than places repeat', () => {
        expect(indexes(0, 4)).toEqual([ 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1 ]);
        expect(new Set(positions(0, 4)).size).toBe(11);
    });

    test('no photos — nothing', () => {
        expect(ringWindow(0, 0)).toEqual([]);
    });
});
