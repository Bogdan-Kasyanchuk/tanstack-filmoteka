import { describe, expect, test } from 'vitest';

import { countryName, languageName } from './intl.server';

describe('countryName', () => {
    test('names the country in the page language', () => {
        expect(countryName('US', 'en')).toBe('United States');
        expect(countryName('US', 'uk')).toBe('Сполучені Штати');
    });

    test('an unknown code falls back to the TMDB name, then to the code', () => {
        expect(countryName('XX', 'uk', 'Nowhere')).toBe('Nowhere');
        expect(countryName('XX', 'uk')).toBe('XX');
    });
});

describe('languageName', () => {
    test('names the language in the page language', () => {
        expect(languageName('es', 'en')).toBe('Spanish');
        expect(languageName('es', 'uk')).toBe('іспанська');
    });

    test('a TMDB-only code like `cn` gets the TMDB name', () => {
        expect(languageName('cn', 'uk', '广州话 / 廣州話')).toBe('广州话 / 廣州話');
    });

    test('`xx` (no language) without a TMDB name stays a code', () => {
        expect(languageName('xx', 'en', '')).toBe('xx');
    });

    test('a malformed code does not throw', () => {
        expect(languageName('123x', 'en', 'Strange')).toBe('Strange');
    });
});
