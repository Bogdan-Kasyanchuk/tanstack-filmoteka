import { SearchParamError, notFound } from '@tanstack/react-router';

// `onError` сторінок списків (page-lists, D3): невалідний search
// (`?type=550`, `?page=abc`) — сторінка «не знайдено» з 404, а не помилка.
//
// `notFound()` з самої `validateSearch` не спрацює: роутер загортає будь-яку
// її помилку в `SearchParamError`. Зате помилку валідації він передає в
// `onError` роуту, і кинутий звідти `notFound()` уже стає 404 — і на SSR, і
// при клієнтському переході.
//
// Інші помилки (`loader`, TMDB) ідуть далі без змін: їх показує сторінка помилки.
export function notFoundOnInvalidSearch(error: unknown) {
    if (error instanceof SearchParamError) {
        throw notFound();
    }
}
