// Одна таблиця свіжості для трьох класів даних (design.md, D10).
//
// Звідси беруть і `staleTime` у queryOptions (скільки клієнт не перезапитує),
// і CDN-заголовки відповіді (cache.server.ts) — щоб ці два числа не розійшлися.

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

type Freshness = {
    // мілісекунди — як чекає TanStack Query
    staleTime: number,
    // секунди — як чекають заголовки; `null` — CDN не кешує
    cdn: { sMaxAge: number, staleWhileRevalidate: number } | null
};

export const FRESHNESS = {
    list: {
        staleTime: HOUR * 1000,
        cdn: { sMaxAge: HOUR, staleWhileRevalidate: DAY }
    },
    details: {
        staleTime: DAY * 1000,
        cdn: { sMaxAge: DAY, staleWhileRevalidate: 7 * DAY }
    },
    // Пошук персональний за запитом і змінюється з кожною літерою —
    // CDN заповнився б одноразовими записами.
    search: {
        staleTime: 5 * MINUTE * 1000,
        cdn: null
    }
} as const satisfies Record<string, Freshness>;

export type FreshnessClass = keyof typeof FRESHNESS;
