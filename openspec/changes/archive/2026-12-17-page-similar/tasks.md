## 1. Фундамент: канвас, фікстури, повідомлення, дрібниці UI kit

- [x] 1.1 🤖 Перечитати дошки `Similar`, `SimilarTV`, `MobileSimilar`, `MobileSimilarTV` і журнал (`handoff`, `handoff2`). Якщо версія канвасу вже не `1797434274-96df` — записати нову в design.md (Context) і звірити розміри картки тайтлу, бейджі, відступи. Перевірка — у design.md актуальна версія; розбіжності виправлені в артефактах або їх немає.
- [x] 1.2 🤖 Фікстури (D9):
  - `scripts/record-tmdb-fixtures.ts`: `movie-550-similar-p1` і `tv-1396-similar-p1` (en, uk, `page: 1`);
  - перезаписати: `node --env-file=.env scripts/record-tmdb-fixtures.ts` (без ключа — попросити користувача);
  - схеми в `src/tmdb/schemas/fixtures.test.ts` — `pageOf(mediaCard('movie' | 'tv'))`.

  Перевірка — `yarn vitest run src/tmdb tests/fixtures` зелений; `lookup('movie/550/similar', page=1)` знаходить запис.
- [x] 1.3 🤖 Сценарій мока `SIMILAR_NONE_ID` у `tests/e2e/tmdb-mock/scenarios.ts` (D9): деталі — фікстура `movie/550` з `similar: { page: 1, results: [], total_pages: 0, total_results: 0 }`; `movie/<id>/similar` — порожня сторінка. Перевірка — `yarn typecheck` зелений; e2e 6.3 спирається на нього.
- [x] 1.4 🤖 Повідомлення (D8):
  - нові ключі `action_back_to_movie`, `action_back_to_show` в обидва `messages/*.json`;
  - en `section_similar_tv` → «Similar TV shows», `page_similar_tv_description` → «Similar TV shows to {title}.».

  Перевірка — `yarn vitest run src/lib/messages.test.ts` зелений; `yarn i18n:compile` без помилок.
- [x] 1.5 🤖 `SIMILAR_POSTER_SIZES` (`(min-width: md) 80px, 60px`) у `src/lib/imageSizes.ts` і рядок у `tmdbImage.test.ts`, що звіряє брейкпоінт (D6). Перевірка — `yarn vitest run src/lib/tmdbImage.test.ts` зелений.
- [x] 1.6 🤖 `SectionTitle` — необов'язковий проп `as: 'h1' | 'h2'`, за замовчуванням `h2` (D7). Наявні виклики не змінюються. Перевірка — RTL-тест: `as="h1"` дає `heading` рівня 1 з тими самими класами; `yarn typecheck` зелений.

## 2. Запити сторінки

- [x] 2.1 🤖 `src/components/similar/similarQueries.ts` з тестом (D2):
  - `similarQueries(media, id, page)` → `{ details, similar }`, мова — `getLocale()` у момент виклику;
  - тест: `details.queryKey` дорівнює `detailsQueries(media, id).details.queryKey` для обох мов і обох `media`; `similar.queryKey` — `['tmdb', 'similar', { media, id, page, locale }]`; зміна мови між викликами дає інший ключ.

  Перевірка — `yarn vitest run src/components/similar` зелений.

## 3. Вигляд

- [x] 3.1 🤖 `src/components/similar/SimilarTitleCard.tsx` + RTL (D6; spec «Similar page content»):
  - уся картка — `<Link>` на `/movies/$id` чи `/tv-shows/$id`;
  - розмитий бекдроп `w300` з `alt=""`; без `backdropPath` — `bg-panel` без `<img>`;
  - постер `SIMILAR_POSTER_SIZES` з `alt=""`, без постера — `NoImage`;
  - назва, бейджі (тип accent, рік, 18+, рейтинг зі `Star`), жанри « • », «Back to movie» / «Back to show» з `ChevronRight`;
  - розклад mobile / `md` за дошками; класи — `cn([…])` по брейкпоінтах.

  Тест (`renderAtUrl`):
  - на `/uk/tv-shows/1396/similar` посилання веде на `/uk/tv-shows/1396`;
  - «Back to show» для TV і «Back to movie» для фільму;
  - без року, рейтингу, жанрів — жодних порожніх бейджів і рядка;
  - `img` бекдропа й постера мають `alt=""`.

  Перевірка — `yarn vitest run src/components/similar` зелений; `scan_classnames` / `scan_cn_order` без зауважень.
- [x] 3.2 🤖 `src/components/similar/SimilarPage.tsx` + RTL (D1, D7):
  - пропси `media`, `id`, `page`; дані — два `useSuspenseQuery(similarQueries(...))`;
  - порядок: `Breadcrumbs` «<розділ> / <назва> / Similar» → картка → h1 (`SectionTitle as="h1"`, «Similar movies» / «Similar TV shows») → `CardGrid` з `MediaCard` (`CARD_GRID_SIZES`, `priority` для `FIRST_ROW`) → `Pagination`.

  Тест на фікстурах (`QueryClient` з даними `loadMediaDetails` / `loadSimilar`, як `MediaDetailsPage.test.tsx`):
  - крихти й h1 в порядку;
  - 20 карток;
  - посилання в крихтах на `/movies` і `/movies/550`;
  - ключі карток — `${media}-${id}`.

  Перевірка — тест зелений.

## 4. Роут Similar movies (навчальний блок)

- [x] 4.1 🤖 Червоні тести для 👤 4.2 — `src/routes/movies/$id_.similar.test.ts` (node), за зразком `movies/$id.test.ts`; опції читати через вузький тип (D4, D5, D10; spec «Similar addresses», «Similar page not found», «Similar document»):
  - **`validateSearch`:**
    - `{}` → `{ page: 1 }`;
    - `{ page: 2 }` → `{ page: 2 }`;
    - `abc`, `0`, `501` → кидає;
    - `onError` з `SearchParamError` → `notFound()`;
  - **`loaderDeps`:** `{ search: { page: 3 } }` → `{ page: 3 }`;
  - **`loader`** з підставним `ensureQueryData` (дані — `loadMediaDetails` / `loadSimilar` на MSW, `vi.mock('@/tmdb/cache.server')`):
    - просить `media-details` і `similar` разом, поки жоден проміс не відпущено;
    - повертає деталі;
    - `hasSimilar: false` → `notFound()`;
    - перша сторінка з `results: []` → `notFound()`;
  - **`head`:**
    - з деталями 550 і `match.search.page = 2` → title «Similar movies: Fight Club, page 2 | Filmoteka», опис «Similar movies to Fight Club.»;
    - `page = 1` — без «page»;
    - без `loaderData` — `{}` і не кидає;
  - **e2e-скелет у `tests/e2e/similar.spec.ts`:**
    - `/movies/550/similar` → h1 «Similar movies», `<title>` з назвою;
    - `/movies/abc/similar`, `?page=abc`, `/movies/<SIMILAR_NONE_ID>/similar` → 404.

  Перевірка — `yarn vitest run src/routes/movies` червоний саме на заглушці (немає `validateSearch` / `loader` / `head`), а не через синтаксис тесту.
- [x] 4.2 👤 Дописати роут `src/routes/movies/$id_.similar.tsx` поверх заглушки:
  - `validateSearch` + `search.middlewares` + `onError` + `loaderDeps`;
  - паралельний `loader` з `notFound()` за даними;
  - `head` з `loaderData` і `match.search`;
  - компонент: `Route.useParams()` + `Route.useLoaderDeps()` → `<SimilarPage media="movie" … />` (3.2).

  Підказки:
  1. **Напрям.** Це суміш двох роутів, які ти вже писав:
     - search — як у `movies/index.tsx`, лише без `type`;
     - паралельний `loader` — як у `movies/$id.tsx`.

     Нове одне: «не знайдено» тут вирішує не адреса, а вміст відповіді. Тому `notFound()` кидається з `loader` після того, як обидва запити повернулися (D4). Опції запитів — з `similarQueries('movie', id, page)` (2.1). Ключ деталей у неї той самий, що на сторінці деталей, і саме тому перехід із деталей не запитує їх удруге.
  2. **API.**
     - `validateSearch: z.object({ page: page.default(1) })`, `stripSearchParams({ page: 1 })`, `onError: notFoundOnInvalidSearch` — як у `movies/index.tsx`.
     - `loaderDeps: ({ search }) => ({ page: search.page })`. Без нього зміна `?page` не перезапускає `loader`.
     - `throw notFound()` з `loader` — Router → Guide → [Not Found Errors](https://tanstack.com/router/latest/docs/framework/react/guide/not-found-errors), розділ «Throwing your own notFound errors».
     - `head: ({ loaderData, match }) => …` — назва з `loaderData.title`, сторінка з `match.search.page`. Заголовок — `listTitle(m.section_similar_movies(), [ title ], page)`, опис — `m.page_similar_movies_description({ title })`.
  3. **Майже код.**

     ```tsx
     loader: async ({ context, params, deps }) => {
         const queries = similarQueries('movie', params.id, deps.page);
         const [ details, similar ] = await Promise.all([
             context.queryClient.ensureQueryData(queries.details),
             context.queryClient.ensureQueryData(queries.similar)
         ]);

         if (!details.hasSimilar || similar.results.length === 0) {
             throw notFound();
         }

         return details;
     },
     ```

     Подумай:
     - Чому перевірка стоїть після `Promise.all`, а не між двома послідовними `await`? Що втрачаємо і що виграємо (D4)?
     - Навіщо друга умова, якщо `hasSimilar` уже є?
     - Чому `page` у `head` береться з `match.search`, а не з `loaderDeps`?

  Перевірка — тести 4.1 (Vitest) зелені; `yarn typecheck` зелений; `scan_arrows` без зауважень.
- [x] 4.3 🤖 Рев'ю 👤 4.2:
  - 404 і на SSR, і при клієнтському переході;
  - `getLocale()` лише в момент виклику (через фабрику);
  - `loaderDeps` рівно `{ page }`;
  - `head` без `loaderData` не кидає;
  - формат за `tailwind-format`.

  Зауваження — у чат; правки робить користувач. Перевірка — після правок `yarn vitest run src/routes/movies` зелений.

## 5. Роут Similar TV

- [x] 5.1 🤖 `src/routes/tv-shows/$id_.similar.tsx` за зразком 4.2 після рев'ю (`media: 'tv'`, `m.section_similar_tv()`, `m.page_similar_tv_description`), тест `tv-shows/$id_.similar.test.ts`: `head` на деталях 1396 («Similar TV shows: Breaking Bad»), `loader` просить `media-details` і `similar` з `media: 'tv'`. Перевірка — `yarn vitest run src/routes/tv-shows` зелений.

## 6. e2e

- [x] 6.1 🤖 `tests/e2e/similar.spec.ts` — вміст (spec «Similar page content»):
  - `/movies/550/similar` desktop: крихти «Movies / Fight Club / Similar», картка з «Movie», «1999» і «Back to movie», h1, 20 карток, пагінація;
  - mobile 390: таб-бар підсвічує Movies, «Back to movie» у картці;
  - `/uk/tv-shows/1396/similar`: тексти українською, картка веде на `/uk/tv-shows/1396`;
  - пагінація: сторінка 2 → `?page=2`, назад на 1 → адреса без `page`.

  Перевірка — `yarn test:e2e similar` зелений (без запущеного `yarn dev`).
- [x] 6.2 🤖 Документ і кеш (spec «Similar document», «Similar shares title data with details»):
  - `<title>` на `?page=2` (en) і на `/uk/movies/550/similar`;
  - `<title>` змінюється при клієнтському переході на сторінку 2;
  - `Netlify-CDN-Cache-Control` з `s-maxage=86400`;
  - перехід «Similar movies» з `/movies/550` робить запит схожих на `/_serverFn`, але не деталей; перехід назад карткою тайтлу — без запиту деталей.

  Перевірка — `yarn test:e2e similar` зелений.
- [x] 6.3 🤖 404 і без JS (spec «Similar page not found», «Similar renders on the server and without JavaScript»):
  - статус 404 для `/movies/abc/similar`, `/movies/550/similar?page=abc`, `?page=501`, `/movies/<SIMILAR_NONE_ID>/similar`, `/tv-shows/999999999/similar`;
  - клієнтський 404 — посилання з `/e2e-titled` на `/movies/<SIMILAR_NONE_ID>/similar`; дописати його в `src/routes/e2e-titled.tsx`;
  - без JS: у HTML картка, 20 карток і пагінація, сторінка 2 відкривається посиланням.

  Перевірка — `yarn test:e2e similar` зелений.

## 7. Завершення

- [x] 7.1 🤖 Заміряти розмір HTML `/movies/550/similar` (`curl -s localhost:3000/movies/550/similar | wc -c`, gzip — `| gzip | wc -c`) і записати в design.md (Risks). Якщо понад ~150 KB без стиснення — обговорити з користувачем легкий запит назви (D2, альтернатива). Перевірка — число в design.md.
- [x] 7.2 🤖 Документація:
  - `CLAUDE.md` — розділ «Сторінки схожих»: роут, `similarQueries` і спільний ключ деталей, 404 за `hasSimilar`, картка тайтлу;
  - `migration-master-plan.md` — зміна 8 ✅ з датою, O5 і O9 (частина 8) ✅.

  Перевірка — `git diff` двох файлів.
- [x] 7.3 🤖 Ревізія формату: `node .claude/skills/tailwind-format/scripts/scan_classnames.mjs src` і `scan_cn_order`, `scan_values`, `scan_arrows`. Перевірка — сканери без зауважень по нових файлах.
- [x] 7.4 🤖 `yarn check` і `yarn specs:check`. Перевірка — обидві команди зелені.
- [x] 7.5 🤖 `scripts/check-deploy.ts` — нові перевірки:
  - `/movies/550/similar` — статус 200, `<title>` «Similar movies: Fight Club | Filmoteka»;
  - `/uk/movies/550/similar` — «Схожі фільми: Бійцівський клуб | Фільмотека»;
  - повторний запит — CDN-hit не довше доби.

  Перевірка — `node scripts/check-deploy.ts http://localhost:3000` після `yarn build && yarn preview`: нові рядки є у виводі (CDN-перевірка локально може бути пропущена, як і для деталей).
- [ ] 7.6 👤 (обліковий запис) Preview-деплой PR на Netlify; `node scripts/check-deploy.ts <url>`. Перевірка — усі перевірки зелені, зокрема нові з 7.5.

  **Відкладено (2026-12-17).** PR #11 злито в `develop`, але Netlify віддає 503 `usage_exceeded` на весь сайт (ліміт акаунта), тож `check-deploy` нічого не перевірив. Рішення користувача — архівувати зараз. Локально на `yarn build && yarn preview` пройшли всі перевірки, крім CDN. Прогнати `check-deploy` на продакшні разом із наступною зміною: нові перевірки сторінок схожих там уже є.
