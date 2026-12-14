import { describe, expect, test } from 'vitest';

import { LOCALES, ogLocale, tmdbLanguage } from './locale';

describe('locale', () => {
    test('supports English and Ukrainian, English first', () => {
        expect(LOCALES).toEqual([ 'en', 'uk' ]);
    });

    test('maps a locale to the TMDB language tag', () => {
        expect(tmdbLanguage('en')).toBe('en-US');
        expect(tmdbLanguage('uk')).toBe('uk-UA');
    });

    test('maps a locale to the Open Graph locale', () => {
        expect(ogLocale('en')).toBe('en_US');
        expect(ogLocale('uk')).toBe('uk_UA');
    });

    // Нова мова в project.inlang мусить отримати і тег TMDB, і og:locale.
    test.each(LOCALES)('%s has both a TMDB language and an og:locale', locale => {
        expect(tmdbLanguage(locale)).toMatch(/^[a-z]{2}-[A-Z]{2}$/);
        expect(ogLocale(locale)).toMatch(/^[a-z]{2}_[A-Z]{2}$/);
    });
});
