import { describe, expect, test } from 'vitest';

import { LOCALES, tmdbLanguage } from './locale';

describe('locale', () => {
    test('supports English and Ukrainian, English first', () => {
        expect(LOCALES).toEqual([ 'en', 'uk' ]);
    });

    test('maps a locale to the TMDB language tag', () => {
        expect(tmdbLanguage('en')).toBe('en-US');
        expect(tmdbLanguage('uk')).toBe('uk-UA');
    });
});
