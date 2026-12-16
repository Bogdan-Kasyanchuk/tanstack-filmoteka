import { notFound } from '@tanstack/react-router';

// Параметри шляху сторінок деталей (page-movie-tv-details, D1, D11).
//
// Рядок з адреси → число, або сторінка «не знайдено». Регулярка, а не
// `z.coerce` чи `Number()`: ті пропустили б `0550` і `1e3` — інші адреси того
// самого тайтлу. `notFound()` з `params.parse` роутер пропускає як є (на
// відміну від `validateSearch`, що загортає помилки в `SearchParamError`), тож
// `onError` роуту не потрібен — порівняй з `listSearch.ts`.

const POSITIVE = /^[1-9]\d*$/;

// Сезон 0 — «Specials», тож нуль дозволений, але без ведучих нулів.
const NON_NEGATIVE = /^(0|[1-9]\d*)$/;

function parse(raw: string, pattern: RegExp) {
    const value = Number(raw);

    if (!pattern.test(raw) || !Number.isSafeInteger(value)) {
        throw notFound();
    }

    return value;
}

export function parseId(raw: string) {
    return parse(raw, POSITIVE);
}

export function parseSeason(raw: string) {
    return parse(raw, NON_NEGATIVE);
}
