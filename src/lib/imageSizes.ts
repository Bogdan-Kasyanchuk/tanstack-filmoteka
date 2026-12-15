import { breakpoints } from './breakpoints';

// Атрибути `sizes` для картинок TMDB (app-shell-design-system, D6): яку
// ширину займе картинка на кожному брейкпоінті. Браузер за ним вибирає
// варіант зі srcset ще до CSS. Брейкпоінти — з breakpoints.ts, тест
// tmdbImage.test.ts звіряє числа.

// Сітка карток (CardGrid): контент до 1280, колонки від 200, проміжок 24.
// На xl — 5 колонок по (1280 − 4 × 24) / 5 ≈ 237px; між md і xl —
// щонайбільше ~30vw (3 колонки одразу над md); нижче md — 3 колонки.
export const CARD_GRID_SIZES = `(min-width: ${ breakpoints.xl }px) 237px, (min-width: ${ breakpoints.md }px) 30vw, 33vw`;

// Плитка людини в ряду (PersonTile, CardRow `people`): на xl — 6 у ряду,
// (1280 − 5 × 16) / 6 = 200px; між md і xl — частка ширини вікна; на mobile —
// 128 (`basis-32`).
export const PERSON_TILE_SIZES = `(min-width: ${ breakpoints.xl }px) 200px, (min-width: ${ breakpoints.md }px) 16vw, 128px`;

// Медіа-картка в ряду (CardRow `media`): на xl — 5 у ряду, (1280 − 4 × 24) / 5
// ≈ 237px; між md і xl — п'ята частина вікна; на mobile — 128 (`basis-32`).
export const CARD_ROW_SIZES = `(min-width: ${ breakpoints.xl }px) 237px, (min-width: ${ breakpoints.md }px) 20vw, 128px`;

// Постер CSS-кільця hero (PosterRing, page-home D3): 150 × 225 на desktop,
// 100 × 150 на mobile.
export const RING_POSTER_SIZES = `(min-width: ${ breakpoints.md }px) 150px, 100px`;
