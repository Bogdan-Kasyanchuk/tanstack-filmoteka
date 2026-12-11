## 0. Передумова

- [x] 0.1 🤖 Розбіжність шаблону заголовка. `src/lib/seo.ts` (5.2 `bootstrap-project`, писав користувач) дає `X | Filmoteka`, а `seo.test.ts`, `document.spec.ts` і spec `document-shell` чекали `Filmoteka | X`. Рішення користувача (2026-12-11): новий порядок свідомий. Оновлено:
  - вимогу Title template у `openspec/specs/document-shell/spec.md` (напряму, бо це головна специфікація);
  - `seo.test.ts` і `document.spec.ts`;
  - згадку шаблону в `CLAUDE.md`.

  Перевірка — `yarn vitest run src/lib/seo.test.ts` зелений, `yarn test:e2e document` зелений.

## 1. Query й роутер

- [x] 1.1 🤖 Залежності `@tanstack/react-query` і `@tanstack/react-router-ssr-query` (версії — design.md, Context). Перевірка — `yarn install` без peer-попереджень.
- [x] 1.2 🤖 Query в роутері (design.md, D9):
  - `src/router.tsx`: `QueryClient` на кожен виклик `getRouter()` з `retry` за D9, `setupRouterSsrQueryIntegration`, `context: { queryClient }`;
  - `__root.tsx` → `createRootRouteWithContext<{ queryClient: QueryClient }>()`.

  У коментарях — чому клієнт створюється на запит. Перевірка — `yarn check` зелений, `curl -s localhost:3000/` віддає заглушку як раніше, `yarn test:e2e` зелений.

## 2. Ядро

- [x] 2.1 🤖 Червоні тести:
  - `src/lib/locale.test.ts` — `LOCALES`, `tmdbLanguage('uk')` → `uk-UA`;
  - `src/tmdb/freshness.test.ts` — три класи й числа з D10;
  - `src/env.server.test.ts` — `TMDB_API_URL` за замовчуванням `https://api.themoviedb.org/3`, невалідна URL → помилка;
  - `src/tmdb/fetch.server.test.ts` (MSW):
    - URL з `api_key` і `language`;
    - 404 → `isNotFound`;
    - 500 → `TmdbError` зі статусом;
    - таймаут (параметр `timeoutMs` у тесті малий, MSW `delay('infinite')`) → `TmdbError` 504;
    - відповідь не за схемою → `TmdbError` 502;
    - жодне повідомлення помилки не містить ключа.

  Перевірка — тести червоні через відсутні модулі чи поведінку, а не через синтаксис.
- [x] 2.2 🤖 Ядро за D3/D6/D10/D11:
  - `src/lib/locale.ts`;
  - `src/tmdb/freshness.ts`;
  - `TMDB_API_URL` в `env.server.ts` і `.env.example`;
  - `src/tmdb/fetch.server.ts` (`fetchTmdb`, `TmdbError`);
  - тестовий env у `vitest.config.ts` (`test.env`), щоб модулі з `@/env.server` імпортувалися без `vi.hoisted`.

  Перевірка — тести 2.1 зелені, `yarn check` зелений.
- [x] 2.3 🤖 `src/tmdb/cache.server.ts` — `cacheFor(class)` за D10 + тест з підміненими `setResponseHeader`/`getResponseHeader`:
  - `details` → `s-maxage=86400`;
  - `details`, потім `list` → 3600;
  - `list`, потім `details` → лишається 3600;
  - `search` поверх будь-чого → `no-store`;
  - `Cache-Control` браузера — `max-age=0`.

  Перевірка — `yarn test` зелений.

## 3. Фікстури й моки TMDB

- [x] 3.1 🤖 `scripts/record-tmdb-fixtures.ts` (D11) — запис набору в `en` і `uk` у `tests/fixtures/tmdb/`, маніфест `index.json` без ключа. Записати фікстури з ключем із `.env`. Перевірка:
  - `node --env-file=.env scripts/record-tmdb-fixtures.ts` створює файли зі списку D11;
  - `grep -rF "$TMDB_API_KEY" tests/fixtures` нічого не знаходить;
  - розмір теки ≈ 2 MB.
- [x] 3.2 🤖 `tests/fixtures/tmdb/lookup.ts` («запит → фікстура | 404 `status_code: 34`», зіставлення за шляхом і `language`, без `api_key`) і `tests/msw/tmdb.ts` (обробник `http.get` поверх `lookup`) + тест lookup'а. Перевірка — `yarn test`: відомий запит дає фікстуру, невідомий — 404.

## 4. Схеми — основа

- [x] 4.1 🤖 Основа схем (D4–D7), усе з тестами на фікстурах `movie/popular`, `tv/popular`, `person/popular`, `trending/all/day`:
  - `src/tmdb/schemas/primitives.ts` — `text`, `date`, `positiveOrNull`, `score`;
  - `src/tmdb/intl.server.ts` — назви країн і мов з фолбеком;
  - `src/tmdb/schemas/cards.ts` — фабрики `mediaCard(media)`, `personCard`, `card` (multi), `pageOf(itemSchema)` з обрізанням `totalPages` до 500 і прибиранням дублів за `key`; хелпер `ensurePageInRange(result, requestedPage)` → `notFound()`.

  Крайові випадки тестів — через `structuredClone` + перевизначення:
  - `""` → `null`;
  - `vote_count: 0` → `score: null`;
  - movie і tv з однаковим `id` → різні `key`;
  - дубль у відповіді → один запис;
  - `total_pages: 9000` → 500;
  - невідомий ISO-код → назва від TMDB.

  Перевірка — `yarn test` зелений, у view model немає `genre_ids`/`popularity` (тест на ключі об'єкта).

## 5. Перша server function (навчальний блок)

- [x] 5.1 🤖 Червоний тест `src/tmdb/lists.test.ts`:
  - `mediaListInput`:
    - `movie` + `now_playing` — ок;
    - `movie` + `airing_today` — помилка;
    - `page` 0 і 501 — помилка;
    - `locale: 'de'` — помилка.
  - `loadMediaList` (MSW на фікстурах):
    - `movie/popular` p1 `en` і `uk` — `Page<MediaCard>`, назви мовою запиту;
    - `tv/airing_today` — TMDB отримав `timezone=Europe/Kyiv`;
    - `page: 2` з порожніми `results` → `isNotFound`;
    - `cacheFor` викликано з `'list'`.
  - `mediaListQueryOptions`:
    - ключ містить `media`, `type`, `page`, `locale`;
    - `en` і `uk` — різні ключі;
    - однаковий вхід — однаковий ключ;
    - `staleTime` = `FRESHNESS.list.staleTime`.

  Перевірка — тест червоний через відсутні `src/tmdb/lists.ts` / `lists.server.ts`.
- [x] 5.2 👤 `getMediaList` + `mediaListQueryOptions` (design.md, D1, D2, D9, D13):
  - `src/tmdb/lists.ts`: `mediaListInput`, server fn `getMediaList`, `mediaListQueryOptions`;
  - `src/tmdb/lists.server.ts`: `loadMediaList`.

  Перевірка — `lists.test.ts` зелений, `yarn check` зелений, `yarn build` проходить (import protection не скаржиться).
  - Підказка 1: server fn = перевірений вхід + handler, який нічого не вміє сам, лише кличе серверну функцію завантаження. Розклади по двох файлах, як у D1: те, що можна імпортувати в роут (схема входу, server fn, `queryOptions`), і те, що лише на сервері (`fetchTmdb` + схема сторінки карток з 4.1). Шлях TMDB складається з `media` і `type`; TV-спискам потрібен ще один параметр (D6). `queryOptions` — це просто «ключ + функція + свіжість» в одному об'єкті.
  - Підказка 2:
    - вхід — `z.discriminatedUnion('media', [z.object({ media: z.literal('movie'), type: z.enum([…]), page, locale }), …])`;
    - server fn — `createServerFn().validator(schema).handler(({ data }) => …)`. У Start 1.170 метод зветься `.validator`, у новішій документації — `inputValidator` ([Server Functions](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions));
    - опції — `queryOptions({ queryKey, queryFn, staleTime })` з `@tanstack/react-query` ([Query Options](https://tanstack.com/query/latest/docs/framework/react/guides/query-options));
    - уже готові: `fetchTmdb(path, { schema, locale, params })`, `pageOf(mediaCard(media))`, `ensurePageInRange`, `cacheFor('list')`, `FRESHNESS.list.staleTime`.
  - Підказка 3:
    ```ts
    // lists.server.ts
    export async function loadMediaList(input: MediaListInput) {
        const result = await fetchTmdb(`${ input.media }/${ input.type }`, {
            schema: pageOf(mediaCard(input.media)),
            locale: input.locale,
            params: { page: input.page, ...(input.media === 'tv' ? { timezone: 'Europe/Kyiv' } : {}) }
        });

        ensurePageInRange(result, input.page);
        cacheFor('list');

        return result;
    }

    // lists.ts
    export const getMediaList = createServerFn()
        .validator(mediaListInput)
        .handler(({ data }) => loadMediaList(data));

    export const mediaListQueryOptions = (input: MediaListInput) => queryOptions({
        queryKey: [ 'tmdb', 'media-list', input ],
        queryFn: () => getMediaList({ data: input }),
        staleTime: FRESHNESS.list.staleTime
    });
    ```
- [x] 5.3 🤖 Рев'ю 5.2: коментарі по суті, правки — за погодженням; решта операцій (розділи 6–7) пишеться за погодженим патерном. Перевірка — користувач підтвердив, що рев'ю закрите.

## 6. Решта списків і пошук

- [x] 6.1 🤖 `getTrending` (`card` для `all`, вужчі схеми для `movie`/`tv`/`person`) і `getPeopleList` у `lists.*` + тести. Тест-доказ O6: `trendingQueryOptions` для головної й `/trending/day` дає однаковий ключ. Перевірка — `yarn test` зелений.
- [x] 6.2 🤖 `getHomeHero` у `lists.*` + тести (D6):
  - жанри з `genre/movie/list`, кеш у пам'яті модуля на добу (тест: другий виклик не робить запиту жанрів);
  - en-фолбек опису (тест: uk-фікстура з порожнім `overview` → англійський текст і рівно один додатковий запит).

  Перевірка — `yarn test` зелений.
- [x] 6.3 🤖 `getSearch` і `getSearchPreview` у `search.*` + тести:
  - вхід: `query` `"   "` → помилка без запиту, `adult: 'foo'` → помилка;
  - прев'ю: 3 паралельні запити, до 5 карток у групі;
  - лічильники: `all` = сума; `total_results: 10000` → `capped: true`;
  - `page` 50 при 3 сторінках → `isNotFound`; порожня p1 → порожній результат;
  - клас `search`.

  Перевірка — `yarn test` зелений.

## 7. Деталі

- [x] 7.1 🤖 `getMediaDetails` у `media.*` для `movie` і `tv` + схеми деталей, тести на фікстурах 550 і 1396:
  - `credits` → cast + `CrewDepartment[]` зі злиттям (тест: людина-режисер і сценарист — по разу в кожному відділі);
  - відео YouTube у порядку D5;
  - соцмережі;
  - країни й мови через `intl` (uk: `US` → «Сполучені Штати»);
  - `runtime`/`budget`/`revenue` `0` → `null`;
  - en-фолбек `overview` через `translations`;
  - `recommendations` p1, `hasSimilar`;
  - для `tv` — сезони, creators, мережі;
  - неіснуючий `id` → `isNotFound`;
  - клас `details`.

  Перевірка — `yarn test` зелений; тест на розмір: серіалізована view model 550 менша за сиру відповідь щонайменше вдвічі (O1).
- [x] 7.2 🤖 `getRecommendations`, `getSimilar`, `getReviews` у `media.*` + тести:
  - відгуки: `rating: null` лишається `null`; нормалізація `avatarPath` `"/https://…"`; ключ без мови, запит завжди `en-US`;
  - `ensurePageInRange`.

  Перевірка — `yarn test` зелений.
- [x] 7.3 🤖 `getSeason` (`tv/{id}?append_to_response=season/{n}`, en-фолбек через `…/season/{n}/translations` лише за потреби) і `getEpisode` (`append_to_response=credits,external_ids,images,videos,translations`) у `tv.*` + тести:
  - сезон містить назву й рік шоу, картки епізодів без crew і гостей;
  - епізод: crew за відділами, cast + гості, кадри, IMDb/Wikidata, `runtime: null` → `null`;
  - сезон 0 приймається;
  - неіснуючий сезон → `isNotFound`.

  Перевірка — `yarn test` зелений.
- [x] 7.4 🤖 `getPerson` у `person.*` + тести на фікстурі 17288:
  - фільмографія: cast без дублів (персонажі через « / »), crew за відділами зі злиттям посад, `episodeCount` у TV-ролей, сортування за датою;
  - фото з голосами;
  - соцмережі з TikTok/YouTube;
  - en-фолбек біографії.

  Перевірка — `yarn test` зелений.
- [x] 7.5 🤖 `getOrganization` (`company` | `network`) в `organization.*` + тести: `description: ""` → `null`, `parent_company` рядок / об'єкт / `null` → назва або `null`, країна через `intl`. Перевірка — `yarn test` зелений.
- [x] 7.6 🤖 Тест «кожна фікстура з маніфесту проходить свою схему» (ловить дрейф TMDB після перезапису фікстур). Перевірка — `yarn test` зелений; навмисно зіпсоване поле у фікстурі робить тест червоним.

## 8. Заглушка `/` і e2e

- [x] 8.1 🤖 Мок TMDB для e2e за D11:
  - `tests/e2e/tmdb-mock/server.ts` на `node:http` поверх `lookup`;
  - `playwright.config.ts` — `webServer` масивом (мок на `:3101`, `yarn dev` з `TMDB_API_URL=http://localhost:3101/3`).

  Перевірка — наявні `yarn test:e2e` зелені, `curl -s 'localhost:3101/3/movie/popular?language=en-US'` віддає фікстуру (запит з append — з тим самим append, D11).
- [x] 8.2 🤖 Червоний `tests/e2e/data.spec.ts`:
  - `/` показує назви перших фільмів з фікстури `movie/popular` (en);
  - HTML відповіді не містить `genre_ids`, `original_title`, `popularity`;
  - за весь сеанс сторінки немає запитів на `api.themoviedb.org`;
  - заголовок `Netlify-CDN-Cache-Control` документа `/` містить `s-maxage=3600`.

  Перевірка — тест червоний, бо заглушка ще без даних.
- [x] 8.3 🤖 Заглушка `/` за D12 (`loader` → `ensureQueryData`, компонент → `useSuspenseQuery`, список із `data-testid="popular-movies"`). Перевірка — `data.spec.ts` зелений. Якщо падає перевірка заголовка, `setResponseHeader` під час SSR не доходить до документа (design.md, Risks). Тоді — фолбек `headers()` на роуті, запис у D10 і знову зелений тест.

## 9. Деплой (обліковий запис)

- [x] 9.1 🤖 Червоний чек деплою `scripts/check-deploy.ts <url>` (`node scripts/check-deploy.ts https://…`):
  - `/robots.txt` містить `Disallow: /`;
  - `<title>` на `/` — `Filmoteka`;
  - `/` містить `data-testid="popular-movies"` з ≥ 1 елементом (справжній TMDB);
  - другий запит `/` має `Cache-Status` з `hit`;
  - `/` без ключа TMDB у тілі.

  Перевірка — на `http://localhost:3000` скрипт падає на `Cache-Status` (локально CDN немає) — очікувано червоний.
- [x] 9.2 👤 (обліковий запис) Сайт на Netlify, змінні, перший деплой — перенесено з `bootstrap-project`, 8.2. Перевірка — `node scripts/check-deploy.ts https://develop--<сайт>.netlify.app` зелений.
  - Зроблено 2026-12-11: сайт `tanstack-filmoteka`, production-гілка поки `develop` (у `main` ще немає коду), `APP_URL=https://tanstack-filmoteka.netlify.app`. `check-deploy` на цій адресі — 5/5, `Cache-Status: "Netlify Durable"; hit; ttl=3473`. Коли `main` отримає код — production на `main`, `develop` як branch deploy, `APP_URL` окремо для контексту Branch deploys.
  - Підказка 1: потрібні три речі:
    - сайт, прив'язаний до репозиторію (налаштування збірки вже в `netlify.toml`);
    - дві змінні оточення;
    - стабільна адреса, за якою `APP_URL` збігається з реальною.

    Preview кожного PR має свою адресу, а гілка `develop` як branch deploy — сталу.
  - Підказка 2: Netlify Docs:
    - Import from Git → Get started with Git;
    - Environment variables → Overview (scope «Functions» + «Builds», значення можна задати окремо для контексту «Branch deploys»);
    - Branch deploys;
    - Caching → `Cache-Status` header.

    `APP_URL` для branch deploy — `https://develop--<сайт>.netlify.app`, для production — основний домен.
  - Підказка 3:
    1. app.netlify.com → Add new project → Import an existing project → GitHub → репозиторій. Build command і publish підтягнуться з `netlify.toml`.
    2. Project configuration → Environment variables:
       - `TMDB_API_KEY` (секрет, scope Functions);
       - `APP_URL` з різними значеннями для Production і Branch deploys.
    3. Deploys → Branches and deploy contexts → Branch deploys: `develop`.
    4. Push у `develop`.
    5. `node scripts/check-deploy.ts https://develop--<сайт>.netlify.app`.

## 10. Документація й завершення

- [x] 10.1 🤖 Документація:
  - `CLAUDE.md` — розділ «Дані»:
    - `src/tmdb/` і розріз `x.ts` / `x.server.ts`;
    - одна фабрика `queryOptions` на операцію;
    - таблиця свіжості;
    - фікстури й команда перезапису;
    - мок e2e і попередження про `reuseExistingServer`;
  - `TMDB_API_URL` у списку env;
  - master plan — позначки закритих пунктів (баги 3.1, 3.2-дані, 5.1, 5.3, 5.5-дані, 6.1, 6.2-дані, 6.4, 7.2, 7.3; O1–O4, O6, O8, O15, O17) і рішення щодо `region`.

  Перевірка — нова сесія Claude Code знаходить, як додати операцію, без розпитувань.
- [x] 10.2 🤖 Фінальна перевірка: `yarn check` і `yarn test:e2e` зелені (зокрема `secrets.spec.ts` — ключ не в `dist/client`), `yarn specs:check` без структурних помилок, `openspec validate tmdb-data-layer --strict` без помилок. Перевірка — вивід усіх команд показаний користувачу.
