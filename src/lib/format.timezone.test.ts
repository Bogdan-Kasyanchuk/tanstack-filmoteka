import { afterAll, beforeAll, expect, test, vi } from 'vitest';

import { formatDate } from './format';

// Сценарій Date does not shift west of UTC (i18n-routing, D6). Окремий
// файл: пояс процесу змінюється лише тут і не зачіпає інших тестів.
// Node перечитує TZ на льоту, тож це той самий браузер у Лос-Анджелесі.

beforeAll(() => {
    vi.stubEnv('TZ', 'America/Los_Angeles');
});

afterAll(() => {
    vi.unstubAllEnvs();
});

test('the time zone is really west of UTC', () => {
    // Наївне `new Date('2026-07-15')` — північ UTC, тобто ще 14 липня тут.
    expect(new Date('2026-07-15').getDate()).toBe(14);
});

test('a date without time stays on its day in America/Los_Angeles', () => {
    expect(formatDate('2026-07-15', 'en')).toBe('July 15, 2026');
    expect(formatDate('2026-07-15', 'uk')).toBe('15 липня 2026 р.');
});
