import { breakpoints } from './breakpoints';

// Атрибути `sizes` для картинок TMDB (app-shell-design-system, D6): яку
// ширину займе картинка на кожному брейкпоінті. Браузер за ним вибирає
// варіант зі srcset ще до CSS. Брейкпоінти — з breakpoints.ts, тест
// tmdbImage.test.ts звіряє числа.

// Сітка карток (CardGrid): контент до 1280, колонки від 200, проміжок 24.
// На xl — 5 колонок по (1280 − 4 × 24) / 5 ≈ 237px; між md і xl —
// щонайбільше ~30vw (3 колонки одразу над md); нижче md — 3 колонки.
export const CARD_GRID_SIZES = `(min-width: ${ breakpoints.xl }px) 237px, (min-width: ${ breakpoints.md }px) 30vw, 33vw`;

// Плитка людини в ряду (PersonTile): 150 на desktop, 108 на mobile.
export const PERSON_TILE_SIZES = `(min-width: ${ breakpoints.md }px) 150px, 108px`;
