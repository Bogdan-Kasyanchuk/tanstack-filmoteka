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

// Постер hero деталей (page-movie-tv-details, D9): 350 × 525 від md, 136 × 204
// на mobile. Той самий рядок іде в preload з `head()` — інакше браузер
// завантажив би інший варіант, ніж потім показав.
export const HERO_POSTER_SIZES = `(min-width: ${ breakpoints.md }px) 350px, 136px`;

// Плитка Cast (CardRow `cast`, D10): на xl — 8 у ряду, (1280 − 7 × 16) / 8 =
// 146px; між md і xl — восьма частина вікна; на mobile — 128.
export const CAST_ROW_SIZES = `(min-width: ${ breakpoints.xl }px) 146px, (min-width: ${ breakpoints.md }px) 12vw, 128px`;

// Кадр прев'ю відео (CardRow `videos`, D6): на xl — 4 у ряду, (1280 − 3 × 24) / 4
// = 302px; між md і xl — чверть вікна; на mobile — 270 (`basis-67.5`).
export const VIDEO_ROW_SIZES = `(min-width: ${ breakpoints.xl }px) 302px, (min-width: ${ breakpoints.md }px) 24vw, 270px`;

// Постер картки сезону (D11): 95 від md, 80 на mobile.
export const SEASON_POSTER_SIZES = `(min-width: ${ breakpoints.md }px) 95px, 80px`;

// Постер картки тайтлу на сторінці схожих (page-similar, D6): 80 від md, 60 на
// mobile.
export const SIMILAR_POSTER_SIZES = `(min-width: ${ breakpoints.md }px) 80px, 60px`;

// Картка епізоду в сітці сезону (page-season-episode-modal, D10): на xl —
// 4 колонки, (1280 − 3 × 24) / 4 = 302px; від lg — 4 колонки, ~23vw; від md —
// 3 колонки, ~31vw; на mobile — 2 колонки, ~50vw.
export const EPISODE_CARD_SIZES = `(min-width: ${ breakpoints.xl }px) 302px, (min-width: ${ breakpoints.lg }px) 23vw, (min-width: ${ breakpoints.md }px) 31vw, 50vw`;

// Кадр угорі модалки епізоду (D10): 320 від md, 150 на mobile.
export const EPISODE_DIALOG_STILL_SIZES = `(min-width: ${ breakpoints.md }px) 320px, 150px`;

// Кадри таба Media (D10): модалка 800 з падінгами 20 — 760; 4 колонки з
// проміжком 16 — (760 − 3 × 16) / 4 = 178px; на mobile 2 колонки, ~50vw.
export const EPISODE_STILL_GRID_SIZES = `(min-width: ${ breakpoints.md }px) 178px, 50vw`;

// Прев'ю відео таба Media (D10): 2 колонки від md, (760 − 16) / 2 = 372px; на
// mobile — одна, на всю ширину панелі.
export const EPISODE_VIDEO_GRID_SIZES = `(min-width: ${ breakpoints.md }px) 372px, 100vw`;

// Фото в ряду галереї людини (page-person, D5): на xl — 8 колонок з проміжком
// 12, (1280 − 7 × 12) / 8 ≈ 150px; від lg — 6, ~16vw; від md — 5 з проміжком
// 8, ~19vw; на mobile — 3, ~31vw.
export const PHOTO_ROW_SIZES = `(min-width: ${ breakpoints.xl }px) 150px, (min-width: ${ breakpoints.lg }px) 16vw, (min-width: ${ breakpoints.md }px) 19vw, 31vw`;

// Фото CSS-кільця галереї (PhotoRing, page-person, D6): 160 × 240 від md,
// 124 × 186 на mobile.
export const PHOTO_RING_SIZES = `(min-width: ${ breakpoints.md }px) 160px, 124px`;

// Фото в модалці (PhotoDialog, gallery-viewer-and-crew, D2): до 421 — найбільша
// ширина `profile` (h632); на mobile — вікно без падінгів по 20.
export const PHOTO_DIALOG_SIZES = `(min-width: ${ breakpoints.md }px) 421px, calc(100vw - 40px)`;

// Картинка рядка (RowFrame: фільмографія, попап пошуку): 44 × 66 на всіх ширинах.
export const ROW_IMAGE_SIZES = '44px';
