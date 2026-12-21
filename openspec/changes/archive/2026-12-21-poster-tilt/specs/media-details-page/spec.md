## MODIFIED Requirements

### Requirement: Details hero

Hero SHALL містити:
- бекдроп тайтлу із затемненням як декор (без доступного імені); без бекдропа — лише фон;
- хлібні крихти: «Home / Movies / <назва>» або «Home / TV Shows / <назва>»;
- постер тайтлу або плейсхолдер без картинки;
- бейджі: тип (MOVIE / TV SHOW) акцентом, рік (фільм — рік виходу, серіал — рік старту), «18+» для дорослого тайтлу;
- назву — заголовок першого рівня; під нею слоган, якщо він є;
- плитки статистики (вимога «Details statistics»), жанри бейджами, посилання на соцмережі;
- творців серіалу (Creators) з підписом «Created by»: рядки людей (ui-kit «Person rows», без посади), кожен — посилання на сторінку людини; немає творців — немає й підпису. На ширині від 1320 px творці стоять праворуч від назви й плиток, на меншій — над кнопками;
- кнопки «Watch trailer» (є хоча б одне відео) і «Similar movies» / «Similar TV shows» (TMDB має схожі тайтли).

Посилання на соцмережу MUST мати доступне ім'я — назву мережі (IMDb, Wikidata, Facebook, Instagram, X, TikTok, YouTube) — і відкриватися в новій вкладці. Невідомий рік, слоган, жанри чи соцмережі MUST NOT давати порожніх елементів. «Similar movies» веде на `/movies/<id>/similar`, «Similar TV shows» — на `/tv-shows/<id>/similar`, поточною мовою.

Постер на ширині від 768 px — 350 × 525, на меншій — 136 × 204. Він похитується й нахиляється за курсором або пристроєм (spec `ui-kit`, «Hero poster tilt»). Коли користувач просить менше руху (`prefers-reduced-motion`), постер нерухомий.

#### Scenario: Movie hero
- **WHEN** відкрито `/movies/550`
- **THEN** h1 — «Fight Club», бейджі «MOVIE» і «1999», слоган «Mischief. Mayhem. Soap.», крихти «Home / Movies / Fight Club»

#### Scenario: Social link names
- **WHEN** у фільму є IMDb, Wikidata і Facebook, а Instagram і X немає
- **THEN** у hero рівно три посилання соцмереж з іменами «IMDb», «Wikidata», «Facebook»

#### Scenario: Creators in TV hero
- **WHEN** відкрито `/tv-shows/1396`
- **THEN** у hero під підписом «Created by» — «Vince Gilligan» з посиланням на його сторінку; заголовка «Creators» на сторінці немає

#### Scenario: No trailer button without videos
- **WHEN** у тайтлу немає відео
- **THEN** кнопки «Watch trailer» немає

#### Scenario: Similar button keeps the language
- **WHEN** на `/uk/movies/550` активовано «Схожі фільми»
- **THEN** відкривається `/uk/movies/550/similar`
