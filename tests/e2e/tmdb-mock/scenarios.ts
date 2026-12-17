// Особливі відповіді мока TMDB для e2e (окремий модуль: його імпортують і
// сервер, і тести, а `server.ts` при імпорті запустив би сервер).
//
// Тайтл, у якого падають відгуки (page-movie-tv-details, 8.1; spec «Reviews
// failure»): деталі — з фікстури 550, відгуки — 500. Свій id, щоб паралельні
// тести на 550 цього не бачили.
export const REVIEWS_FAIL_ID = 550550;

// Тайтл без схожих (page-similar, D9; spec «Similar page not found»): деталі —
// фікстура 550 з порожнім `similar` (тож `hasSimilar` false і кнопки Similar
// немає), а окремий ендпоінт схожих — порожня перша сторінка.
export const SIMILAR_NONE_ID = 550551;

const EMPTY_PAGE = { page: 1, results: [], total_pages: 0, total_results: 0 };

export type ScenarioResponse = { status: number, body: unknown };

// `null` — звичайна відповідь з фікстур.
export function scenario(path: string, lookup: (path: string) => ScenarioResponse): ScenarioResponse | null {
    if (path === `movie/${ REVIEWS_FAIL_ID }/reviews`) {
        return { status: 500, body: { status_code: 11, status_message: 'Internal error: Something went wrong, contact TMDB.' } };
    }

    if (path === `movie/${ REVIEWS_FAIL_ID }`) {
        return lookup('movie/550');
    }

    if (path === `movie/${ SIMILAR_NONE_ID }/similar`) {
        return { status: 200, body: EMPTY_PAGE };
    }

    if (path === `movie/${ SIMILAR_NONE_ID }`) {
        const details = lookup('movie/550');

        return details.status === 200
            ? { status: 200, body: { ...details.body as object, id: SIMILAR_NONE_ID, similar: EMPTY_PAGE } }
            : details;
    }

    return null;
}
