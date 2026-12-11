import { z } from 'zod';

// Примітиви схем TMDB (design.md, D4). TMDB позначає «невідомо» по-різному:
// `null`, відсутнім полем, `""` або `0`. У view model «невідомо» — завжди `null`,
// щоб сторінка не показала «0 хв» чи порожній рядок як значення (баг 5.1).

// Текст: порожній або з одних пробілів — `null`.
export const text = z.string().nullish().transform(value => {
    return value && value.trim() !== '' ? value : null;
});

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// Дата лишається рядком `YYYY-MM-DD`: `new Date('2026-07-15')` — опівніч UTC,
// і на захід від UTC день зсувається. Форматування — Intl у компонентах.
// Будь-що, крім ISO-дати, — `null`: одна дивна дата не має валити сторінку.
export const date = z.string().nullish().transform(value => {
    return value && ISO_DATE.test(value) ? value : null;
});

// Тривалість, бюджет, касові збори: `0` у TMDB означає «невідомо».
export const positiveOrNull = z.number().nullish().transform(value => {
    return value && value > 0 ? value : null;
});

// Оцінка без жодного голосу — не нуль, а відсутність оцінки.
export function score(voteAverage: number | null | undefined, voteCount: number | null | undefined) {
    return voteCount && voteCount > 0 && voteAverage !== null && voteAverage !== undefined
        ? voteAverage
        : null;
}
