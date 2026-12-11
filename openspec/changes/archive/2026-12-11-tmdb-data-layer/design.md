## Context

Мотивація — `proposal.md`. Вимоги — `specs/tmdb-data/spec.md`.

**Стан.** Каркас з `bootstrap-project`:
- єдина server fn — `getAppUrl` (`src/lib/appUrl.ts`);
- Query ще немає;
- `tests/setup.ts` уже має MSW `setupServer` з `onUnhandledFrame: 'error'` без обробників.

**Звідки беремо.**
- `next-filmoteka`:
  - `services/tmdb/*` — шляхи й `append_to_response`;
  - `helpers/transformData.ts` — які поля показуються;
  - `shemas.ts` — як **не** треба (типи без nullable).
- Канвас `1796824827-4f50`, журнал і дошки Main, Detail, Person, SearchPopover, Search. Звідти — які дані потрібні сторінкам:
  - hero — `movie/popular` p1 з назвами жанрів;
  - оцінка 0–10 + голоси;
  - тривалість «2h 37m»;
  - crew за відділами без обрізання;
  - модалка епізоду: Overview / Cast & crew / Media;
  - лічильники табів попапу;
  - фото Person з голосами;
  - розмір зірки в сузір'ї — голоси.

**Перевірено живими запитами (2026-12-11):**

| Факт | Наслідок |
|---|---|
| `movie/now_playing` з `region=UA` — 47 результатів, `upcoming` — 10; без `region` — 6678 | `region` не задаємо (як у старому, світовий список) |
| `tv/1396?append_to_response=season/1` повертає сезон з епізодами | O4 одним запитом |
| `movie/550?append_to_response=…,translations` — 154 KB, з них `translations` 30 KB | en-фолбек 6.1 без другого запиту; вага лишається на сервері |
| `tv/…/episode/1?append_to_response=credits,external_ids,images,videos,translations` — 36 KB; `credits` має `cast`, `crew`, `guest_stars`; `external_ids` має `imdb_id`, `wikidata_id` | один запит на модалку |
| `search/{multi,movie,tv,person}?query=the` → `total_results` 10000 у всіх | TMDB обрізає тотал — ознака `capped` |
| Відгуки `movie/550/reviews`: `rating: null` у частини | 5.1 — `null` у view model |
| `company/508`: `description: ""`, `parent_company: null` | `""` → `null` |
| Неіснуючий `movie/99999999` → HTTP 404 | → `notFound()` |
| `Intl.DisplayNames('uk', { type: 'region' }).of('US')` → «Сполучені Штати»; невідомий код повертається як є (`'xx'`) | фолбек на назву від TMDB |

**API встановленого Start 1.170.1** (перевірено в `node_modules`, документація в мережі місцями новіша):
- `createServerFn()` за замовчуванням `method: 'GET'`;
- валідатор — `.validator(schema)` (не `inputValidator`);
- `setResponseHeader`, `getResponseHeader` — з `@tanstack/react-start/server`;
- `notFound()`, кинутий у handler, обробляє `server-functions-handler`.

**Версії (`npm view`, 2026-12-11):** `@tanstack/react-query` 5.108.7, `@tanstack/react-router-ssr-query` 1.167.3 (peer `@tanstack/react-router >=1.170.33`).

## Goals / Non-Goals

**Goals:**
- Сторінкові зміни 5–11 не пишуть жодного запиту до TMDB. Вони беруть `xxxQueryOptions(...)` і отримують готову view model.
- Кожне правило spec має тест: Vitest на фікстурах + MSW, e2e — на локальному моку TMDB.

**Non-Goals:**
- **Переклад відділів і посад crew, `useTmdbLabels`** — зміна 3 (i18n). Тут відділи й посади англійською, як їх дає TMDB.
- **Paraglide і визначення мови з URL** — зміна 3. Тут мова — параметр операцій, заглушка `/` передає `'en'`.
- **URL картинок, `srcset`, розміри** — зміна 4 (`TmdbImage`). View model несе шляхи (`posterPath`), а не URL.
- **Сторінки, loader'и з `validateSearch`, нескінченні списки** — фаза B. `getRecommendations` дає будь-яку сторінку, склеювання — у зміні 7.
- **Rate limiting** — зникає разом із проксі (7.1). CDN-кеш знімає більшість навантаження.

## Decisions

### D1. Модуль `src/tmdb/`, розріз `x.ts` / `x.server.ts`

```
src/lib/locale.ts                 LOCALES, Locale, tmdbLanguage()
src/tmdb/
  input.ts                        спільні частини входу: page, locale, id, сезон, MAX_PAGE (D2)
  freshness.ts                    таблиця класів свіжості (D10)
  fetch.server.ts                 fetchTmdb, TmdbError (D3)
  cache.server.ts                 cacheFor(class) — CDN-заголовки (D10)
  intl.server.ts                  назви країн і мов (D6)
  schemas/                        zod сирих відповідей + .transform() у view model (D4, D5)
  lists.ts      lists.server.ts   getMediaList, getHomeHero, getTrending, getPeopleList
  media.ts      media.server.ts   getMediaDetails, getRecommendations, getSimilar, getReviews
  tv.ts         tv.server.ts      getSeason, getEpisode
  person.ts     person.server.ts  getPerson
  search.ts     search.server.ts  getSearch, getSearchPreview
  organization.ts organization.server.ts  getOrganization
```

- **`x.ts` (ізоморфний):**
  - zod-схема входу;
  - server fn: `createServerFn().validator(input).handler(({ data }) => loadX(data))`;
  - `xQueryOptions(input)`.

  Його імпортують роути й компоненти.
- **`x.server.ts`:** `loadX(input)` — `fetchTmdb` + схема + `cacheFor`.

Чому розріз:
1. **Межа клієнт/сервер.** Компілятор Start вирізає з клієнтського бандла лише тіло handler'а та імпорти, які після цього стали непотрібні (так `appUrl.ts` імпортує `@/env.server`). Функція `loadX` на верхньому рівні `x.ts` лишилася б у клієнті разом з `fetch.server.ts`, і import protection зламав би build. У `x.server.ts` її не пропустить сам захист.
2. **Тести.** Vitest працює без плагіна Start (D9 `bootstrap-project`), тож server fn у тесті не викликати. `loadX` — звичайна async-функція: її тестуємо з MSW, а схему входу — напряму.

Альтернатива: файл на операцію (14 × 2). Відкинута: забагато дрібних файлів, а домени й так природно групують операції.

### D2. Server fn: GET, zod-валідатор, тонкий handler
- `createServerFn()` — GET за замовчуванням. Вхід серіалізується в query string, тож однаковий вхід дає однакову URL, яку CDN може кешувати (D10).
- `.validator(schema)` — та сама zod-схема, що в тестах. Невалідний вхід кидає помилку до виклику `loadX`, тож запиту до TMDB немає.
- Handler — один рядок `loadX(data)`. Логіка живе в `x.server.ts`.
- Межі входу — спільні примітиви в `src/tmdb/input.ts` (рев'ю 5.3); схема операції лише складає їх:
  - `page`: `z.int().min(1).max(MAX_PAGE)`, `MAX_PAGE = 500` — те саме число обрізає `totalPages`;
  - `id`: `z.int().positive()`;
  - сезон: `z.int().min(0)` (сезон 0 — «Specials»);
  - `query`: `z.string().trim().min(1)`;
  - `adult`: `z.boolean()`;
  - список: `z.discriminatedUnion('media', …)`, щоб `type` був з правильного набору.

### D3. `fetchTmdb` — єдиний вихід у TMDB

```
fetchTmdb(path, { schema, locale?, params? }) → z.output<schema>
```

- **URL:** `${ env.TMDB_API_URL }/${ path }`; `api_key` і `language` (`en-US` / `uk-UA` з `tmdbLanguage()`) у query.
- **Таймаут:** `AbortSignal.timeout(8000)` (7.2).
- **Статуси:**
  - 404 → `throw notFound()` з `@tanstack/react-router`;
  - інший не-OK → `TmdbError(status, path)`;
  - `TimeoutError` → `TmdbError(504, path)`;
  - мережева помилка → `TmdbError(502, path)`.
- **Розбір:** `schema.safeParse(json)`. Невдача → `console.error` зі шляхом і `z.prettifyError`, далі `TmdbError(502, path)`.
- **Ключ:** у `TmdbError` і логах лише `path` без query string. Помилку `fetch` (у неї в `cause` може бути URL з ключем) не прокидаємо як є: загортаємо в `TmdbError`.
- **Без ретраїв:** TMDB або швидкий, або лежить. Повтор лише подвоїть очікування.

Альтернатива: Bearer-токен v4 замість `api_key` у query — ключ тоді не опиняється в URL. Відкинута поки що: env і Netlify налаштовані на v3-ключ. Перехід — маленька окрема зміна, якщо знадобиться.

### D4. Схеми: лише поля, які показуємо; nullable — як насправді
- `z.object` за замовчуванням відкидає невідомі ключі. Схема описує лише поля, які йдуть у view model, тож усе інше зникає ще до кешу (O1).
- Примітиви — в `schemas/primitives.ts`:

  | Примітив | Сирий TMDB | У view model |
  |---|---|---|
  | `text` | `string \| null \| undefined` | `string \| null`; `""` → `null` |
  | `date` | так само | ISO-рядок `YYYY-MM-DD` \| `null` |
  | `positiveOrNull` | `0` | `null` (runtime, budget, revenue) |
  | `score(voteAverage, voteCount)` | `voteCount = 0` | `null` |

- Дати лишаються рядками, а не `Date`. `new Date('2026-07-15')` — це опівніч UTC, у часових поясах на захід від UTC день зсувається. Форматування — `Intl.DateTimeFormat` у зміні 3.
- Типи view model — `z.output<typeof schema>`, ручних `types.ts` немає (O17).
- Поля view model — camelCase. Застосунок не знає назв полів TMDB.

### D5. Форма view model

| Тип | Поля |
|---|---|
| `MediaCard` | `key`, `media: 'movie' \| 'tv'`, `id`, `title`, `posterPath`, `date`, `score`, `voteCount`, `adult` |
| `PersonCard` | `key`, `media: 'person'`, `id`, `name`, `profilePath`, `department`, `adult` |
| `Card` | `MediaCard \| PersonCard` (тренди, `multi`-пошук) |
| `Page<T>` | `page`, `totalPages` (≤ 500), `totalResults`, `results: T[]` |
| `HeroItem` | `MediaCard` + `overview`, `backdropPath`, `genres: string[]` |
| `MediaDetails` | спільне: `media`, `id`, `title`, `tagline`, `overview`, `posterPath`, `backdropPath`, `date`, `score`, `voteCount`, `adult`, `genres`, `originalLanguage`, `spokenLanguages`, `countries`, `homepage`, `productionCompanies`, `socialLinks`, `cast`, `crew: CrewDepartment[]`, `videos`, `recommendations: Page<MediaCard>`, `hasSimilar`. Варіант `movie`: `runtime`, `budget`, `revenue`. Варіант `tv`: `lastAirDate`, `numberOfSeasons`, `numberOfEpisodes`, `showType`, `creators`, `networks`, `seasons` |
| `CrewDepartment` | `department`, `people: { key, id, name, profilePath, jobs: string[] }[]` |
| `Video` | `key` (YouTube), `name`, `type`, `publishedAt` — лише YouTube; порядок: Trailer → Teaser → Clip → решта, усередині — новіші вище |
| `SocialLink` | `provider: 'imdb' \| 'wikidata' \| 'facebook' \| 'instagram' \| 'x' \| 'tiktok' \| 'youtube'`, `url` |
| `Season` | `show: { id, title, year }`, `name`, `overview`, `posterPath`, `date`, `seasonNumber`, `score`, `episodes: EpisodeCard[]` |
| `EpisodeCard` | `number`, `name`, `stillPath`, `date`, `runtime`, `score`, `voteCount`, `episodeType` — без опису, crew і гостей: картка їх не показує, модалка бере `getEpisode` |
| `Episode` | `EpisodeCard` + `overview`, `crew: CrewDepartment[]`, `cast` (постійний каст і гості разом, гості позначені), `stills: Photo[]`, `videos`, `socialLinks` (IMDb, Wikidata) |
| `Person` | `id`, `name`, `department`, `biography`, `birthday`, `deathday`, `placeOfBirth`, `alsoKnownAs`, `profilePath`, `adult`, `homepage`, `socialLinks`, `photos: Photo[]`, `filmography: { cast: Credit[], crew: { department, credits: Credit[] }[] }` |
| `Credit` | `MediaCard` + `character` (cast, усі персонажі через « / ») або `jobs` (crew) + `episodeCount` (TV) |
| `Photo` | `path`, `width`, `height`, `score`, `voteCount` |
| `Review` | `id`, `author: { name, username, avatarPath }`, `rating`, `content`, `createdAt`, `updatedAt` |
| `SearchPreview` | `groups: { movie: MediaCard[], tv: MediaCard[], person: PersonCard[] }` (до 5 кожного), `counts: { movie, tv, person, all }` — кожен `{ total, capped }` |
| `Organization` | `kind`, `name`, `logoPath`, `description`, `headquarters`, `homepage`, `parentCompany`, `country` |

Нюанси:
- **`avatarPath` відгуку.** TMDB іноді віддає `"/https://…"` (gravatar), і тоді це вже абсолютна URL без першого слеша. Нормалізується тут, а не в картинці.
- **`Credit.date` для TV-ролі** — `first_credit_air_date` з `combined_credits` (дата першого епізоду з людиною), а без неї — дата старту шоу. Поруч `episodeCount` — сторінка Person (зміна 10) підпише рік чесно (5.5). Уточнено під час 7.4: раніше вважали, що TMDB дати участі не дає.

Форма — наш найкращий прогноз на основі дошок. Сторінкова зміна може додати поле в схему, це адитивна правка.

### D6. Мова й локалізація
- `src/lib/locale.ts` — `LOCALES = ['en', 'uk'] as const`, `Locale`, `tmdbLanguage(locale)`. У зміні 3 Paraglide дасть свій тип мови; тест тоді звірить, що набори однакові.
- **Країни й мови** — `Intl.DisplayNames(locale, { type: 'region' | 'language' })` за ISO-кодами. Однаково для `origin_country`, `production_countries`, `spoken_languages`, `original_language`, країн компаній і мереж (5.3, 6.2). Якщо `of(code)` повернув сам код (невідомий ICU, як `cn` у TMDB) — беремо назву від TMDB, а за її відсутності — код. Node 24 має full-icu, функції Netlify — теж Node.
- **en-фолбек текстів (6.1)**, лише коли `locale = 'uk'` і локалізований текст порожній:

  | Ресурс | Звідки en-текст |
  |---|---|
  | movie, tv, person, episode | `append_to_response=translations`, переклад з `iso_639_1 = 'en'` |
  | season | у запиті шоу `append` не вкладається, тому окремий запит `tv/{id}/season/{n}/translations`, лише за потреби |
  | hero | якщо хоч в одного з 20 порожній опис — паралельно `movie/popular` p1 `en-US` |

- **Жанри hero** — `genre/movie/list` мовою запиту. Список майже не змінюється, тому кешується в пам'яті модуля на добу для кожної мови. Це не дані користувача, протікання між запитами тут безпечне.
- **TV-списки** — `timezone=Europe/Kyiv` (6.4; той самий пояс був у старому `PARAMETERS.ZONE`).
- **Відео** — `include_video_language`: `en,null` для `en`, `uk,en,null` для `uk` (як у старому).
- **Відгуки** — завжди `en-US`; ключ кешу без мови (O6).

### D7. Ключі карток і злиття дублів
- `key = \`${ media }-${ id }\`` для `MediaCard` / `PersonCard` / `Credit`; для людей у crew — `person-${ id }`. Повтори за `key` в одній відповіді прибираються (TMDB часом дублює запис на межі сторінок і в `multi`) (3.1).
- **Crew тайтлу й епізоду** групується за `department`, усередині — злиття за `id` людини з масивом `jobs`. Порядок відділів — за кількістю людей (Directing і Writing угорі задає сторінка). Не обрізається: на mobile показується повний список (правка дизайну 9.12).
- **Фільмографія.** Cast — злиття за `key` тайтлу, персонажі через « / ». Crew — групи за `department`, у групі злиття за `key` з `jobs` (3.2, 5.5). Сортування — за датою спадно, без дати — в кінці.

### D8. «Не знайдено» і помилки через межу server fn
- `notFound()`, кинутий у `loadX`, Start серіалізує як not-found. `loader` → `ensureQueryData` перекидає його далі, і роутер показує `notFoundComponent` (сама сторінка 404 — зміна 4).
- **Сторінка за межами:** `page > 1` і порожні `results` → `notFound()`. Перша порожня сторінка — легітимний порожній результат.
- `TmdbError` на клієнті приходить як звичайний `Error`: клас при серіалізації не зберігається. Сторінці помилки (зміна 4) статус не потрібен, повідомлення — `TMDB <status> <path>`.

### D9. Query і роутер
- `getRouter()` створює `new QueryClient({ defaultOptions: { queries: { retry } } })` на кожен виклик: на сервері це кожен запит, без протікання кешу між користувачами. Далі `setupRouterSsrQueryIntegration({ router, queryClient })`, `context: { queryClient }`.
- Кеш, наповнений у `loader` на сервері, інтеграція дегідратує в HTML. На клієнті вона гідратує його назад, тож `useSuspenseQuery` не робить повторного запиту.
- `retry`: на сервері `false`; у браузері один повтор, але не для not-found.
- `__root.tsx` — `createRootRouteWithContext<{ queryClient: QueryClient }>()`.
- **`xQueryOptions(input)`:**
  - `queryKey: ['tmdb', '<операція>', input]`, де `input` — об'єкт входу з мовою. Query хешує об'єкти стабільно незалежно від порядку ключів. Для відгуків `input` без мови;
  - `queryFn: ({ signal }) => getX({ data: input, signal })` — Query скасовує запит браузер → сервер, коли він більше не потрібен (рев'ю 5.3);
  - `staleTime` з таблиці D10.
- Головна й `/trending/day` p1 кличуть `trendingQueryOptions({ type: 'all', time: 'day', page: 1, locale })` і ділять запис кешу (O6).

### D10. Свіжість і CDN — одна таблиця

`src/tmdb/freshness.ts`:

| Клас | `staleTime` | CDN `s-maxage` | `stale-while-revalidate` |
|---|---|---|---|
| `list` | 1 год | 3600 | 86400 |
| `details` | 24 год | 86400 | 604800 |
| `search` | 5 хв | — (`no-store`) | — |

`cacheFor(class)` у `loadX` ставить заголовки поточної відповіді через `setResponseHeader`:
- **`Cache-Control: public, max-age=0, must-revalidate`** — браузер не кешує відповідь, свіжість у ньому дає Query;
- **`Netlify-CDN-Cache-Control: public, durable, s-maxage=N, stale-while-revalidate=M`** — лише для CDN Netlify, `durable` ділить кеш між edge-вузлами. Для `search` — `no-store`.

Дані кількох класів у одному документі: під час SSR усі `loadX` пишуть у ту саму відповідь документа. Тому `cacheFor` спершу читає наявний `Netlify-CDN-Cache-Control` і лишає менший `s-maxage`; `no-store` перемагає будь-яке число. Так документ кешується за найкоротшим класом. Окремий клієнтський виклик server fn (GET) отримує заголовок свого класу.

Альтернатива: `headers()` на кожному роуті. Відкинута як основна: дублює знання про класи в 19 роутах. Лишається фолбеком, якщо D10 не підтвердиться (див. Risks).

### D11. Фікстури й моки TMDB

- **Запис:** `scripts/record-tmdb-fixtures.ts`, запуск `node --env-file=.env scripts/record-tmdb-fixtures.ts`, вручну, потрібен ключ.
  - Список запитів скрипта — у ньому самому.
  - Кожна відповідь — `tests/fixtures/tmdb/<назва>.<locale>.json`.
  - `tests/fixtures/tmdb/index.json` — маніфест «шлях + параметри без ключа → файл».
- **Набір:**
  - movie 550 (деталі, recommendations p2, similar p2, reviews p1);
  - tv 1396 (деталі, сезон 1 через `append`, епізод 1×1, translations сезону);
  - person 17288 (на дошці Person);
  - company 508, network 174;
  - `movie/popular` p1, `tv/popular` p1, `tv/airing_today` p1, `person/popular` p1;
  - `trending/all/day` p1;
  - `search/{multi,movie,tv,person}` «the» p1;
  - `genre/movie/list`.

  Усе в `en` і `uk`. Орієнтовно ~2 MB.
- **Крайові випадки** (порожній uk-опис, `runtime: 0`, `rating: null`, дубль у `multi`, той самий `id` у movie і tv) — не окремими файлами. У тесті: `structuredClone(fixture)` + перевизначення поля, тож причина видна там, де перевірка.
- **Параметри записів збігаються з тими, що шле застосунок.** Кадрам епізоду потрібен `include_image_language` (`en,null` / `uk,en,null`, як `include_video_language`): без нього TMDB в `uk` віддає 0 кадрів замість 12 (перевірено 2026-12-11). `getEpisode` (7.3) шле його так само.
- **Пошук відповіді:** `tests/fixtures/tmdb/lookup.ts` — «запит → фікстура або 404 `{ status_code: 34 }`». Зіставляє шлях, `language` і `append_to_response`: без append `tv/1396` (деталі) і `tv/1396?append_to_response=season/1` (сезон) — один запит. Решта параметрів (`page`, `query`, `timezone`, `include_*`, `api_key`) не впливає; їх перевіряють тести, що ловлять сам запит. Ним користуються:
  - Vitest — `tests/msw/tmdb.ts`: обробник `http.get(\`${ base }/*\`)` поверх `lookup`; тести додають його через `server.use(...)` або беруть за замовчуванням;
  - e2e — `tests/e2e/tmdb-mock/server.ts`: голий `node:http` на `:3101` поверх того самого `lookup`.
- **Playwright:** `webServer` — масив: мок і `yarn dev` з `TMDB_API_URL=http://localhost:3101/3`.
- **Env:** `TMDB_API_URL` — `z.url().default('https://api.themoviedb.org/3')` у `env.server.ts`.
- **`.env` і e2e:** плагін `load-env` перекриває тестові змінні значеннями з `.env` (див. CLAUDE.md). `TMDB_API_URL` у `.env` не задаємо, тож e2e піде в мок. Якщо `yarn dev` уже запущений, Playwright візьме його (`reuseExistingServer`), і запити підуть у справжній TMDB. Це попередження — у CLAUDE.md.

Альтернатива: MSW у процесі dev-сервера. Відкинута: вбудовується в код застосунку заради тестів. Окремий процес-мок нічого не знає про застосунок.

### D12. Заглушка `/` з даними
- `loader: ({ context }) => context.queryClient.ensureQueryData(mediaListQueryOptions({ media: 'movie', type: 'popular', page: 1, locale: 'en' }))`.
- Компонент — `useSuspenseQuery(тих самих опцій)`, перші 5 назв списком під наявним текстом.
- Вимоги до сторінок тут немає: це наскрізна перевірка «loader → server fn → TMDB (мок) → дегідратація → гідратація» і того, що preview-деплой справді ходить у TMDB.
- Справжня головна замінить заглушку в зміні 6.

### D13. Порядок навчальної задачі
👤 `getMediaList` + `mediaListQueryOptions` іде одразу після ядра (`fetchTmdb`, примітиви схем, `MediaCard`), до решти операцій. Перша server fn проекту з'являється з рук користувача, а 🤖 пише решту за його патерном після рев'ю. Так проект не підказує готового рішення заздалегідь.

## Що тут вчити

1. **Анатомія server function.**
   - `createServerFn({ method })` → `.validator(schema)` → `.handler(({ data }) => …)`.
   - Що компілятор робить з файлом: на клієнті handler стає RPC-викликом `fetch`, на сервері — звичайним викликом.
   - Подивись, у що перетворюється `lists.ts` у клієнтському бандлі: `yarn build`, далі пошук `getMediaList` у `dist/client`.
   - Документація: Start → Guide → Server Functions.
2. **Межа клієнт/сервер (D1).**
   - Чому `loadX` живе в `*.server.ts`, а не поруч із server fn.
   - Що саме перевіряє import protection і чому build падає, а не тихо тягне код у браузер.
   - Документація: Start → Guide → Import Protection (Execution Model).
3. **GET і кеш.**
   - Як вхід server fn потрапляє в URL (Network у DevTools при клієнтській навігації).
   - Чому однаковий вхід — однакова URL — запис у CDN.
   - Чим `Cache-Control` браузера відрізняється від `Netlify-CDN-Cache-Control`.
   - Документація: Netlify → Caching overview.
4. **`queryOptions`.**
   - Одна фабрика = ключ + функція + свіжість: її беруть і `loader`, і компонент.
   - Як Query хешує ключ-об'єкт.
   - Чому мова в ключі, а у відгуків — ні.
   - Документація: TanStack Query → Guides → Query Options, Query Keys.
5. **`ensureQueryData` vs `useSuspenseQuery` і SSR-гідратація.**
   - `loader` наповнює кеш на сервері, `setupRouterSsrQueryIntegration` дегідратує його в HTML, клієнт гідратує, `useSuspenseQuery` бере готове.
   - Перевір: у Network при першому завантаженні `/` немає запиту до server fn, а в HTML є дані.
   - Документація: Router → Integrations → TanStack Query; Query → Guides → SSR.
6. **zod як межа довіри.**
   - `.transform()` і `z.output` проти `z.input`.
   - Чому схема описує лише потрібні поля: стрип невідомих ключів — це і безпека типів, і O1.
   - Документація: zod 4 → Defining schemas → Transforms.
7. **`notFound()` через межу сервера.** Кинутий на сервері в server fn, він доходить до `notFoundComponent` роуту на клієнті. Документація: Router → Guide → Not Found Errors.
8. **MSW як контракт.** Тест не знає, що є `fetch`: MSW відповідає на мережевому рівні, а `onUnhandledFrame: 'error'` ловить кожен незадекларований запит.

## Risks / Trade-offs

- **[`setResponseHeader` у server fn під час SSR може не потрапити в заголовки документа]** → задачі 8.2–8.3 перевіряють це e2e-тестом на заглушці `/`. Якщо не працює — фолбек `headers()` на роутах з хелпером від класу. D10 тоді оновлюється, вимога spec лишається тою самою.
- **[CDN Netlify може не кешувати відповіді функції з цими заголовками]** → `scripts/check-deploy.ts` (9.1) у 👤 задачі деплою перевіряє `Cache-Status` на другому запиті. Якщо ні — `Cache-Control: public, s-maxage` замість Netlify-специфічного заголовка.
- **[TMDB змінить форму відповіді — строга схема зламає сторінку]** → схеми мінімальні, nullable там, де бачили `null`/`""`. Помилка логує шлях і zod-issue. Фікстури перезаписуються одним скриптом, тест «кожна фікстура проходить свою схему» ловить дрейф після перезапису.
- **[Форма view model вгадана до сторінок]** → дошки дають точний перелік полів. Нове поле — адитивна правка схеми в сторінковій зміні.
- **[Ключ у query string може потрапити в лог `fetch failed`]** → `fetchTmdb` не прокидає оригінальну помилку, лише `TmdbError` зі шляхом. Тест перевіряє, що повідомлення не містить ключа.
- **[Вага фікстур ~2 MB у репо]** → прийнятно для тестових даних. Альтернатива — урізання масивів — зламала б тести злиття, де потрібні повні credits.
- **[In-memory кеш жанрів на функції Netlify]** → холодний старт просто перезапитує список, протухання — доба. Дані не персональні.
- **[3 запити TMDB на кожен набір у попапі пошуку]** → кеш Query 5 хв на клієнті; debounce і мінімум 3 символи — у зміні 11. Рішення погоджене з користувачем 2026-12-11.

## Migration Plan

Нічого не мігрує: шару даних ще немає.

Деплой (👤 задача 9.2, перевірка — `scripts/check-deploy.ts` з 9.1):
1. Сайт на Netlify з репозиторію.
2. Змінні `TMDB_API_KEY` і `APP_URL`.
3. Preview-деплой.
4. Перевірки зі spec `document-shell` + дані на `/` + `Cache-Status` CDN.

Відкат — revert коміту. Сайт на Netlify лишається.

## Open Questions

- Скільки карток кожного типу в прев'ю пошуку — тут 5. Попап (зміна 11) може змінити константу без зміни spec.
