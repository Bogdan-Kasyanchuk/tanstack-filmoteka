import { describe, expect, test } from 'vitest';

// Модуль розбирає process.env під час імпорту (так сервер падає на старті).
// Значення для імпорту — `test.env` у vitest.config.ts.
import { env, parseEnv } from './env.server';

const TMDB_DEFAULT_URL = 'https://api.themoviedb.org/3';

const valid = {
    TMDB_API_KEY: 'test-key',
    APP_URL: 'https://filmoteka.test'
};

describe('parseEnv', () => {
    test('parses a valid environment', () => {
        expect(parseEnv(valid)).toEqual({ ...valid, TMDB_API_URL: TMDB_DEFAULT_URL });
    });

    test('ignores unrelated variables', () => {
        expect(parseEnv({ ...valid, PATH: '/usr/bin' })).toEqual({ ...valid, TMDB_API_URL: TMDB_DEFAULT_URL });
    });

    test('names TMDB_API_KEY when it is missing', () => {
        expect(() => parseEnv({ APP_URL: valid.APP_URL })).toThrow(/TMDB_API_KEY/);
    });

    test('names TMDB_API_KEY when it is empty', () => {
        expect(() => parseEnv({ ...valid, TMDB_API_KEY: '' })).toThrow(/TMDB_API_KEY/);
    });

    test('names APP_URL when it is not a URL', () => {
        expect(() => parseEnv({ ...valid, APP_URL: 'filmoteka' })).toThrow(/APP_URL/);
    });

    test('names APP_URL when it is missing', () => {
        expect(() => parseEnv({ TMDB_API_KEY: valid.TMDB_API_KEY })).toThrow(/APP_URL/);
    });

    // TMDB_API_URL потрібна лише e2e, щоб ходити в локальний мок (design.md, D11).
    test('defaults TMDB_API_URL to the public TMDB API', () => {
        expect(parseEnv(valid).TMDB_API_URL).toBe(TMDB_DEFAULT_URL);
    });

    test('accepts a custom TMDB_API_URL', () => {
        expect(parseEnv({ ...valid, TMDB_API_URL: 'http://localhost:3101/3' }).TMDB_API_URL)
            .toBe('http://localhost:3101/3');
    });

    test('names TMDB_API_URL when it is not a URL', () => {
        expect(() => parseEnv({ ...valid, TMDB_API_URL: 'tmdb' })).toThrow(/TMDB_API_URL/);
    });
});

test('env is parsed from process.env on import', () => {
    expect(env).toEqual({
        TMDB_API_KEY: 'test-key',
        APP_URL: 'http://localhost:3000',
        TMDB_API_URL: TMDB_DEFAULT_URL
    });
});
