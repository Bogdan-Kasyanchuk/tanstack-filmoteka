import { SearchParamError, isNotFound } from '@tanstack/react-router';
import { describe, expect, test } from 'vitest';

import { notFoundOnInvalidSearch } from './listSearch';

// `onError` сторінок списків (page-lists, D3): невалідний search — 404,
// решта помилок іде далі без змін.

describe('notFoundOnInvalidSearch', () => {
    test('an invalid search is not found', () => {
        let caught: unknown;

        try {
            notFoundOnInvalidSearch(new SearchParamError('invalid search'));
        } catch (error) {
            caught = error;
        }

        expect(isNotFound(caught)).toBe(true);
    });

    test('other errors pass through unchanged', () => {
        expect(() => {
            notFoundOnInvalidSearch(new Error('TMDB is down'));
        }).not.toThrow();
    });
});
