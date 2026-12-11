import { describe, expect, test } from 'vitest';

import { date, positiveOrNull, score, text } from './primitives';

describe('text', () => {
    test.each([ '', '   ', null, undefined ])('%j is unknown — null', value => {
        expect(text.parse(value)).toBeNull();
    });

    test('keeps a real text as is', () => {
        expect(text.parse('Mischief. Mayhem. Soap.')).toBe('Mischief. Mayhem. Soap.');
    });
});

describe('date', () => {
    test.each([ '', null, undefined, '2026', '15.07.2026' ])('%j is unknown — null', value => {
        expect(date.parse(value)).toBeNull();
    });

    test('keeps an ISO date as a string, not a Date', () => {
        expect(date.parse('1999-10-15')).toBe('1999-10-15');
    });
});

describe('positiveOrNull', () => {
    test.each([ 0, null, undefined ])('%j is unknown — null', value => {
        expect(positiveOrNull.parse(value)).toBeNull();
    });

    test('keeps a positive number', () => {
        expect(positiveOrNull.parse(139)).toBe(139);
    });
});

describe('score', () => {
    test('no votes — no score, whatever the average', () => {
        expect(score(7.5, 0)).toBeNull();
        expect(score(0, 0)).toBeNull();
        expect(score(7.5, null)).toBeNull();
    });

    test('with votes the average is the score, zero included', () => {
        expect(score(8.4, 31000)).toBe(8.4);
        expect(score(0, 3)).toBe(0);
    });
});
