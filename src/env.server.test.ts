import { describe, expect, test, vi } from 'vitest';

// Модуль розбирає process.env під час імпорту (так сервер падає на старті),
// тому валідні значення мають бути там до імпорту — vi.hoisted іде перед ним.
vi.hoisted(() => {
    process.env.TMDB_API_KEY = 'test-key';
    process.env.APP_URL = 'http://localhost:3000';
});

import { env, parseEnv } from './env.server';

const valid = {
    TMDB_API_KEY: 'test-key',
    APP_URL: 'https://filmoteka.test'
};

describe('parseEnv', () => {
    test('parses a valid environment', () => {
        expect(parseEnv(valid)).toEqual(valid);
    });

    test('ignores unrelated variables', () => {
        expect(parseEnv({ ...valid, PATH: '/usr/bin' })).toEqual(valid);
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
});

test('env is parsed from process.env on import', () => {
    expect(env).toEqual({ TMDB_API_KEY: 'test-key', APP_URL: 'http://localhost:3000' });
});
