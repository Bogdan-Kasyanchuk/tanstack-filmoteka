import { HttpResponse, http } from 'msw';

import { env } from '@/env.server';

import { lookup } from '../fixtures/tmdb/lookup';

// TMDB на фікстурах для Vitest (design.md, D11). Стоїть у tests/setup.ts за
// замовчуванням; тест, якому потрібен інший TMDB (крайовий випадок, помилка,
// перевірка запиту), кладе свій обробник через `server.use(...)` — він
// перекриває цей.
const BASE = new URL(env.TMDB_API_URL);

function respond(url: URL) {
    const result = lookup(url.pathname.slice(BASE.pathname.length), url.searchParams);

    return HttpResponse.json(result.body as Record<string, unknown>, { status: result.status });
}

export const tmdbHandler = http.get(`${ BASE.href }/*`, ({ request }) => {
    return respond(new URL(request.url));
});

// Той самий TMDB на фікстурах, але кожен запит записується в `requests` —
// для тестів «скільки запитів і з якими параметрами»:
//
//   const requests: URL[] = [];
//   server.use(recordingTmdbHandler(requests));
export function recordingTmdbHandler(requests: URL[]) {
    return http.get(`${ BASE.href }/*`, ({ request }) => {
        const url = new URL(request.url);

        requests.push(url);

        return respond(url);
    });
}

// Шлях запиту без базової адреси: `movie/popular`.
export function tmdbPath(url: URL) {
    return url.pathname.slice(BASE.pathname.length + 1);
}
