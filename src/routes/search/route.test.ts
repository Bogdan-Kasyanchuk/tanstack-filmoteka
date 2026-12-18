import { SearchParamError, isNotFound } from '@tanstack/react-router';
import { describe, expect, test } from 'vitest';

import { Route } from './route';

// Каркас `/search` (зміна search, D1, D2; spec «Search address», «Invalid search
// address is not found»): опції роуту як чисті функції, як у `movies/index.test.ts`.

const options = Route.options as unknown as {
    validateSearch: { '~standard': { validate: (value: unknown) => { value?: unknown, issues?: unknown } } },
    onError: (error: unknown) => void,
    loader?: unknown
};

const DEFAULTS = { query: '', type: 'multi', adult: false, page: 1 };

function validate(input: Record<string, unknown>) {
    return options.validateSearch[ '~standard' ].validate(input);
}

describe('validateSearch', () => {
    test('defaults', () => {
        expect(validate({}).value).toEqual(DEFAULTS);
    });

    test('a full address passes, unknown params are dropped', () => {
        expect(validate({ query: 'the', type: 'person', adult: true, page: 2, sort: 'asc' }).value)
            .toEqual({ query: 'the', type: 'person', adult: true, page: 2 });
    });

    // Роутер читає search через `JSON.parse`: `?query=1917` — число.
    test.each([ [ 1917, '1917' ], [ true, 'true' ], [ null, 'null' ], [ '  the  ', 'the' ], [ '   ', '' ], [ 'it', 'it' ] ])('query %j is the text %j', (query, expected) => {
        expect(validate({ query }).value).toEqual({ ...DEFAULTS, query: expected });
    });

    test.each([
        [ { type: 'collection' } ],
        [ { adult: 'foo' } ],
        [ { adult: 1 } ],
        [ { page: 0 } ],
        [ { page: 501 } ],
        [ { page: 'abc' } ],
        [ { query: [ 'the' ] } ],
        [ { query: { a: 1 } } ]
    ])('%j is rejected', input => {
        expect(validate(input).issues).toBeTruthy();
    });
});

test('an invalid address is not found, other errors pass', () => {
    let caught: unknown;

    try {
        options.onError(new SearchParamError('invalid search'));
    } catch (error) {
        caught = error;
    }

    expect(isNotFound(caught)).toBe(true);
    expect(() => {
        options.onError(new Error('TMDB is down'));
    }).not.toThrow();
});

// Дані вантажить дочірній роут: інакше очікування довше секунди зняло б поле (D1).
test('the frame loads nothing itself', () => {
    expect(options.loader).toBeUndefined();
});
