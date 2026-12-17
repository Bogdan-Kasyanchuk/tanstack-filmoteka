import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// «Запит до TMDB → фікстура або 404» (design.md, D11). Один модуль на двох
// споживачів: MSW-обробник у Vitest (tests/msw/tmdb.ts) і мок-сервер для
// Playwright (tests/e2e/tmdb-mock/server.ts). Тому лише node: і жодних `@/`
// — мок запускає голий node без аліасів Vite.
//
// Фікстури пише scripts/record-tmdb-fixtures.ts.

export type ManifestEntry = {
    file: string,
    // шлях після базової адреси, без слешів по краях: `movie/550`
    path: string,
    // усі параметри запису, крім `api_key`
    params: Record<string, string>
};

export type TmdbMockResponse = {
    status: 200 | 404,
    body: unknown
};

// Відповідь TMDB на невідомий ресурс — дослівно.
export const TMDB_NOT_FOUND = {
    success: false,
    status_code: 34,
    status_message: 'The resource you requested could not be found.'
};

// Що визначає ресурс: шлях, мова і склад append_to_response (`tv/1396` —
// і деталі шоу, і сезон через `append_to_response=season/1`).
// Решта параметрів (`query`, `timezone`, `include_*`, `api_key`) не впливає:
// у наборі по одному запису на ресурс, а перевіряти їх — справа тестів, що
// ловлять сам запит.
const MATCHED_PARAMS = [ 'language', 'append_to_response' ] as const;

// `page` розрізняє записи лише там, де сторінок записано кілька (схожі 550 —
// p1 і p2, page-similar D9): спершу запис саме цієї сторінки, а якщо його
// немає — будь-який запис ресурсу, як і раніше (`/movies?page=2` отримує p1).
const PAGE_PARAM = 'page';

// `import.meta.dirname`, а не `import.meta.url`: у jsdom-тестах URL модуля не `file:`.
const DIR = import.meta.dirname;

let manifest: ManifestEntry[] | undefined;

export function fixtureManifest(): ManifestEntry[] {
    manifest ??= JSON.parse(readFileSync(join(DIR, 'index.json'), 'utf8')) as ManifestEntry[];

    return manifest;
}

// Щоразу новий об'єкт: тест може змінити його для крайового випадку
// (design.md, D11), не зачепивши інших.
export function readFixture(file: string): any {
    return JSON.parse(readFileSync(join(DIR, file), 'utf8'));
}

export function lookup(path: string, params: URLSearchParams): TmdbMockResponse {
    const normalized = path.replace(/^\/+|\/+$/g, '');
    const candidates = fixtureManifest().filter(candidate => {
        return candidate.path === normalized
            && MATCHED_PARAMS.every(name => (candidate.params[ name ] ?? null) === params.get(name));
    });
    const entry = candidates.find(candidate => candidate.params[ PAGE_PARAM ] === params.get(PAGE_PARAM)) ?? candidates[ 0 ];

    return entry
        ? { status: 200, body: readFixture(entry.file) }
        : { status: 404, body: TMDB_NOT_FOUND };
}
