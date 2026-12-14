import { describe, expect, test } from 'vitest';

import { formatDate, formatDateTime, formatMoney, formatNumber, formatRuntime, formatScore, formatYear } from './format';

// Сценарії Locale-aware formatting (i18n-routing, D6). Незалежність від
// часового поясу — окремо, у format.timezone.test.ts.

describe('formatDate', () => {
    test('date in both languages', () => {
        expect(formatDate('2026-07-15', 'en')).toBe('July 15, 2026');
        expect(formatDate('2026-07-15', 'uk')).toBe('15 липня 2026 р.');
    });

    test('unknown date', () => {
        expect(formatDate(null, 'en')).toBeNull();
    });
});

describe('formatYear', () => {
    test('year only, same in both languages', () => {
        expect(formatYear('2026-07-15')).toBe('2026');
    });

    test('unknown date', () => {
        expect(formatYear(null)).toBeNull();
    });
});

describe('formatDateTime', () => {
    // 23:30 UTC 1 травня — це вже 2 травня в Києві (UTC+3 влітку).
    test('date-time is shown in Europe/Kyiv', () => {
        expect(formatDateTime('2024-05-01T23:30:00Z', 'uk')).toBe('2 травня 2024 р.');
        expect(formatDateTime('2024-05-01T23:30:00Z', 'en')).toBe('May 2, 2024');
    });

    test('unknown date-time', () => {
        expect(formatDateTime(null, 'en')).toBeNull();
    });
});

describe('formatRuntime', () => {
    test('hours and minutes', () => {
        expect(formatRuntime(157, 'en')).toBe('2h 37m');
        expect(formatRuntime(157, 'uk')).toBe('2 год 37 хв');
    });

    test('under an hour — minutes only', () => {
        expect(formatRuntime(45, 'en')).toBe('45m');
        expect(formatRuntime(45, 'uk')).toBe('45 хв');
    });

    test('unknown runtime is not "0m"', () => {
        expect(formatRuntime(null, 'en')).toBeNull();
    });
});

describe('formatMoney', () => {
    test('US dollars without cents', () => {
        expect(formatMoney(63000000, 'en')).toBe('$63,000,000');
    });

    test('Ukrainian group separators and the dollar sign', () => {
        // Роздільник груп у uk — нерозривний пробіл; `\s` його ловить.
        expect(formatMoney(63000000, 'uk')).toMatch(/^63\s000\s000\s\$$/);
    });

    test('unknown budget is not "$0.00"', () => {
        expect(formatMoney(null, 'en')).toBeNull();
    });
});

describe('formatNumber', () => {
    test('group separators of the page language', () => {
        expect(formatNumber(31245, 'en')).toBe('31,245');
        expect(formatNumber(31245, 'uk')).toMatch(/^31\s245$/);
    });

    test('unknown number', () => {
        expect(formatNumber(null, 'en')).toBeNull();
    });
});

describe('formatScore', () => {
    test('one digit after the decimal separator of the page language', () => {
        expect(formatScore(8.43, 'en')).toBe('8.4');
        expect(formatScore(8.43, 'uk')).toBe('8,4');
    });

    test('a whole score keeps its digit', () => {
        expect(formatScore(8, 'en')).toBe('8.0');
    });

    test('unknown score', () => {
        expect(formatScore(null, 'en')).toBeNull();
    });
});
