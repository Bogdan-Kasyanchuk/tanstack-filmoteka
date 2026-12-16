import { isNotFound } from '@tanstack/react-router';
import { describe, expect, test } from 'vitest';

import { parseId, parseSeason } from './routeParams';

function failureOf(parse: () => unknown): unknown {
    try {
        parse();
    } catch (error) {
        return error;
    }

    throw new Error('expected the parse to fail');
}

// Параметри шляху сторінок деталей (page-movie-tv-details, D1, D11): одна
// адреса на тайтл — без ведучих нулів, знаків і експонент; решта — 404.
describe('parseId', () => {
    test('a positive integer without leading zeros', () => {
        expect(parseId('550')).toBe(550);
        expect(parseId('1')).toBe(1);
    });

    test.each([ 'abc', '0', '-5', '1.5', '0550', '1e3', '', ' 550', '+550' ])('%j is not found', raw => {
        expect(isNotFound(failureOf(() => parseId(raw)))).toBe(true);
    });

    test('a number beyond safe integers is not found', () => {
        expect(isNotFound(failureOf(() => parseId('9007199254740993')))).toBe(true);
    });
});

describe('parseSeason', () => {
    test('zero is the Specials season', () => {
        expect(parseSeason('0')).toBe(0);
        expect(parseSeason('5')).toBe(5);
    });

    test.each([ '01', '-1', 'abc', '1.0', '' ])('%j is not found', raw => {
        expect(isNotFound(failureOf(() => parseSeason(raw)))).toBe(true);
    });
});
