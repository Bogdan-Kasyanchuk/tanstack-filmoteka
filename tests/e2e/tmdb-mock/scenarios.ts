import { readFixture } from '../../fixtures/tmdb/lookup.ts';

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

// Людина з шістьма фото (page-person, D9; spec «Six photos on different widths»,
// «Next person starts fresh»): фікстура 17288 під іншим id та ім'ям. Це перша
// людина трендів дня — тож на неї веде «Trending today» сторінки людини, і
// перезапис фікстур нічого не ламає.
const trendingPerson = (readFixture('trending-person-day.en.json') as { results: { id: number, name: string }[] }).results[ 0 ]!;

export const PERSON_SIX_PHOTOS_ID = trendingPerson.id;
export const PERSON_SIX_PHOTOS_NAME = trendingPerson.name;

// Пошук (зміна search, D12). Фікстури записані на запит «the», а `lookup` запиту
// не бачить, тож на будь-який інший він віддав би те саме. Ці запити — нічого
// не знайдено, сторінка від `SEARCH_LAST_PAGE + 1` — за межами результатів.
export const SEARCH_NONE_QUERIES = [ 'zorro', 'xyzq' ];
export const SEARCH_LAST_PAGE = 3;
// Запит, на якому TMDB падає, — помилка даних на SSR.
export const SEARCH_FAIL_QUERY = 'kaboom';

type RawPerson = { images: { profiles: unknown[] } };

const SERVER_ERROR = { status_code: 11, status_message: 'Internal error: Something went wrong, contact TMDB.' };
const EMPTY_PAGE = { page: 1, results: [], total_pages: 0, total_results: 0 };

export type ScenarioResponse = { status: number, body: unknown };

// `null` — звичайна відповідь з фікстур.
export function scenario(path: string, params: URLSearchParams, lookup: (path: string) => ScenarioResponse): ScenarioResponse | null {
    if (path.startsWith('search/')) {
        if (params.get('query') === SEARCH_FAIL_QUERY) {
            return { status: 500, body: SERVER_ERROR };
        }

        if (SEARCH_NONE_QUERIES.includes(params.get('query') ?? '')) {
            return { status: 200, body: EMPTY_PAGE };
        }

        if (Number(params.get('page')) > SEARCH_LAST_PAGE) {
            return { status: 200, body: { page: Number(params.get('page')), results: [], total_pages: SEARCH_LAST_PAGE, total_results: 47 } };
        }
    }

    if (path === `movie/${ REVIEWS_FAIL_ID }/reviews`) {
        return { status: 500, body: SERVER_ERROR };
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

    if (path === `person/${ PERSON_SIX_PHOTOS_ID }`) {
        const person = lookup('person/17288');

        if (person.status !== 200) {
            return person;
        }

        const body = person.body as RawPerson;

        return {
            status: 200,
            body: {
                ...body,
                id: PERSON_SIX_PHOTOS_ID,
                name: PERSON_SIX_PHOTOS_NAME,
                images: { ...body.images, profiles: body.images.profiles.slice(0, 6) }
            }
        };
    }

    return null;
}
