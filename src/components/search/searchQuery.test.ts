import { describe, expect, test } from 'vitest';

import { activeQuery, isTooShort, toText } from './searchQuery';

// spec search «Search address», «Search page without a query»; D2.

describe('activeQuery', () => {
    test.each([
        [ 'the', 'the' ],
        [ '  the wire ', 'the wire' ],
        [ 'дім', 'дім' ],
        [ '', null ],
        [ '   ', null ],
        [ 'it', null ],
        [ ' it ', null ],
        // Чотири одиниці UTF-16, але два символи.
        [ '🎬🎬', null ],
        [ '🎬🎬🎬', '🎬🎬🎬' ]
    ])('%j → %j', (text, expected) => {
        expect(activeQuery(text)).toBe(expected);
    });
});

test('isTooShort: only for a non-blank short text', () => {
    expect(isTooShort('it')).toBe(true);
    expect(isTooShort('  ')).toBe(false);
    expect(isTooShort('the')).toBe(false);
});

describe('toText', () => {
    test.each([ [ 1917, '1917' ], [ true, 'true' ], [ null, 'null' ], [ 'the', 'the' ] ])('%j → %j', (value, expected) => {
        expect(toText(value)).toBe(expected);
    });

    test('a list stays a list for the schema to reject', () => {
        expect(toText([ 1 ])).toEqual([ 1 ]);
    });
});
