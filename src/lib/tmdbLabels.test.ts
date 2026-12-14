import { afterEach, describe, expect, test } from 'vitest';

import { getLocale, overwriteGetLocale } from '@/paraglide/runtime';

import { departmentLabel, episodeTypeLabel, showTypeLabel, videoTypeLabel } from './tmdbLabels';

// Сценарій Labels for TMDB values (i18n-routing, D7). Значення — ті самі,
// що в старому useTmdbLabels; українські підписи — з його uk.json.

const departments = {
    'Acting': 'Акторська гра',
    'Art': 'Художнє оформлення',
    'Camera': 'Операторська робота',
    'Costume & Make-Up': 'Костюми та грим',
    'Creator': 'Автор ідеї',
    'Crew': 'Знімальна група',
    'Directing': 'Режисура',
    'Editing': 'Монтаж',
    'Lighting': 'Освітлення',
    'Production': 'Продюсування',
    'Sound': 'Звук',
    'Visual Effects': 'Візуальні ефекти',
    'Writing': 'Сценарій'
};

const showTypes = {
    'Documentary': 'Документальний',
    'Miniseries': 'Мінісеріал',
    'News': 'Новини',
    'Reality': 'Реаліті-шоу',
    'Scripted': 'Ігровий',
    'Talk Show': 'Ток-шоу',
    'Video': 'Відео'
};

// Тип епізоду TMDB дає в snake_case, англійський підпис — людський.
const episodeTypes = {
    standard: [ 'Standard', 'Звичайний' ],
    finale: [ 'Finale', 'Фінал' ],
    mid_season: [ 'Mid-season', 'Середина сезону' ]
};

const videoTypes = {
    'Behind the Scenes': 'За лаштунками',
    'Clip': 'Уривок',
    'Featurette': 'Про створення',
    'Teaser': 'Тизер',
    'Trailer': 'Трейлер'
};

describe('departmentLabel', () => {
    test.each(Object.entries(departments))('%s → %s', (value, uk) => {
        expect(departmentLabel(value, 'uk')).toBe(uk);
        expect(departmentLabel(value, 'en')).toBe(value);
    });
});

describe('showTypeLabel', () => {
    test.each(Object.entries(showTypes))('%s → %s', (value, uk) => {
        expect(showTypeLabel(value, 'uk')).toBe(uk);
        expect(showTypeLabel(value, 'en')).toBe(value);
    });
});

describe('episodeTypeLabel', () => {
    test.each(Object.entries(episodeTypes))('%s → %s', (value, [ en, uk ]) => {
        expect(episodeTypeLabel(value, 'en')).toBe(en);
        expect(episodeTypeLabel(value, 'uk')).toBe(uk);
    });
});

describe('videoTypeLabel', () => {
    test.each(Object.entries(videoTypes))('%s → %s', (value, uk) => {
        expect(videoTypeLabel(value, 'uk')).toBe(uk);
        expect(videoTypeLabel(value, 'en')).toBe(value);
    });
});

describe('unknown values', () => {
    test('an unknown value is shown as TMDB gave it, in both languages', () => {
        expect(videoTypeLabel('Bloopers', 'en')).toBe('Bloopers');
        expect(videoTypeLabel('Bloopers', 'uk')).toBe('Bloopers');
        expect(departmentLabel('Catering', 'uk')).toBe('Catering');
        expect(showTypeLabel('Anime', 'uk')).toBe('Anime');
        expect(episodeTypeLabel('premiere', 'uk')).toBe('premiere');
    });

    // Ключ словника — власна властивість, а не будь-що з прототипу Object.
    test('a value named like an Object prototype member is still unknown', () => {
        expect(videoTypeLabel('toString', 'uk')).toBe('toString');
    });
});

describe('without a locale', () => {
    const original = getLocale;

    afterEach(() => {
        overwriteGetLocale(original);
    });

    test('the language of the current page is used', () => {
        overwriteGetLocale(() => 'uk');

        expect(departmentLabel('Directing')).toBe('Режисура');

        overwriteGetLocale(() => 'en');

        expect(departmentLabel('Directing')).toBe('Directing');
    });
});
