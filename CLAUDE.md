# Filmoteka — TanStack Start

Каталог фільмів, серіалів і персон на TMDB API. Перепис `next-filmoteka` на
TanStack Start + Tailwind v4 + React Three Fiber. Проект водночас навчальний:
частину задач пише користувач (👤 у `tasks.md`) — їх не реалізовувати, поки
він сам не попросить; Claude дає червоний тест, підказки й рев'ю.

Мета, стек, конвенції, режим роботи — `openspec/config.yaml` (поле `context`).
Порядок змін, реєстр багів і оптимізацій — `openspec/handoffs/migration-master-plan.md`.
Робота йде змінами openspec: `/opsx:propose` → `/opsx:apply` → `/opsx:archive`.

## Команди

```bash
yarn dev            # dev-сервер на :3000 (SSR, емуляція Netlify); потрібен .env — див. .env.example
yarn build          # продакшн-збірка: dist/client + функція в .netlify/v1/functions
yarn preview        # перегляд збірки
yarn check          # i18n:compile + lint + typecheck + test — критерій готовності зміни
yarn lint           # ESLint 9 flat (lint:fix — з автоправками)
yarn typecheck      # tsc --noEmit
yarn test           # Vitest: *.test.ts — node, *.test.tsx — jsdom (test:watch — у режимі стеження)
yarn test:e2e       # Playwright: chromium, webkit, mobile 390×844; сам піднімає yarn dev
yarn specs:check    # звірка дельт специфікацій з головними (скіл specs-check); --verify перед архівом
yarn i18n:compile   # компіляція messages/*.json у src/paraglide (сам іде в postinstall і check)

node --env-file=.env scripts/record-tmdb-fixtures.ts   # перезапис фікстур TMDB (потрібен ключ)
node scripts/check-deploy.ts <url>                     # перевірка деплою: robots, title, дані, CDN-кеш, ключ
```

e2e не потребує `.env` і не ходить у справжній TMDB: `playwright.config.ts`
піднімає мок TMDB на фікстурах (`tests/e2e/tmdb-mock/server.ts`, `:3101`) і
передає dev-серверу тестові `APP_URL=http://localhost:3000`, `TMDB_API_KEY` і
`TMDB_API_URL=http://localhost:3101/3`. Але якщо `.env` є, плагін Start
`load-env` перезаписує ними тестові значення — тоді `APP_URL` у `.env` має бути
`http://localhost:3000`, інакше впаде перевірка `og:image`, а `TMDB_API_URL` у
`.env` задавати не можна. **Якщо `yarn dev` уже запущений, Playwright бере його
(`reuseExistingServer`) з його env — і дані йдуть зі справжнього TMDB, тож
`data.spec.ts` може не збігтися з фікстурами. Для e2e з даними зупини свій dev.**

## Архітектура

- **Роутинг** — файловий, `src/routes/*`. `src/routeTree.gen.ts` генерує
  плагін Start — не редагувати. `src/router.tsx` — `getRouter()` (новий роутер
  на кожен серверний запит) і `Register` для типобезпеки.
- **Документ** — `src/routes/__root.tsx`: `head()` (charset, viewport,
  robots `noindex, nofollow`, маніфест, іконки, CSS, `seo()`) і
  `shellComponent` (`<html>`, `<HeadContent />`, `<Scripts />`). `shellComponent`
  рендериться й на помилках/404 — усе, що має бути в кожному документі, живе тут.
  Корінь — `createRootRouteWithContext<{ queryClient }>`: `getRouter()` створює
  `QueryClient` на кожен запит і вмикає `setupRouterSsrQueryIntegration`
  (дегідратація кешу в HTML).
- **SEO** — `src/lib/seo.ts`: `seo({ appUrl?, title?, description?, image? })` →
  масив `meta` (шаблон `X | <назва сайту>`, OG, Twitter; назва — `m.page_site_name()`
  мовою сторінки: Filmoteka / Фільмотека, лого лишається «Filmoteka»). Корінь передає `appUrl`,
  дочірні роути — лише `title`.
- **`head()` ізоморфний** — при клієнтській навігації він виконується в
  браузері. Серверні значення (`APP_URL`) приходять у нього через
  `createServerFn` → `loader` → `head({ loaderData })`, а не читанням env.
- **Env** — `src/env.server.ts` (zod): `TMDB_API_KEY`, `APP_URL`, необов'язковий
  `TMDB_API_URL` (за замовчуванням `https://api.themoviedb.org/3`; лише для
  моку в e2e — у `.env` і на Netlify не задавати). Суфікс
  `.server.ts` — захист: import protection Start не пускає такі файли в
  клієнтський бандл (build падає). `src/server.ts` імпортує env першим, а
  плагін у `vite.config.ts` перевіряє його на старті `yarn dev`.
  `tests/e2e/secrets.spec.ts` шукає ключ у `dist/client`.
- **Тема** — один `@theme` у `src/styles/app.css` («Projector light»): кольори
  `bg/surface/panel/raised/text/muted/dim/lamp/beam/glow/adult`, шрифти `font-sans`
  (Manrope) і `font-display` (Fira Sans Extra Condensed 800), власні шкали
  `text-10…text-120`, `rounded-8/12/16`, брейкпоінти `sm 480 · md 768 · lg 1024 ·
  xl 1320 · xxl 1440`. Стандартні `text-sm`, `rounded-lg` тощо **скинуті** — не
  працюють.
- **`src/lib/breakpoints.ts`** — ті самі числа для `sizes`/`matchMedia`;
  **`src/lib/cn.ts`** — `clsx` + `tailwind-merge`, навчений власних шкал. Обидва
  мають тести, що звіряють їх з `app.css`: додав токен у CSS — онови й тут.
- **Vite-плагіни** (порядок важливий): `tailwindcss` → `paraglideVitePlugin` →
  `tanstackStart` → `viteReact` → `babel` (React Compiler) → `netlify`. Емуляція edge-функцій
  Netlify вимкнена — вона валить dev (design.md зміни `bootstrap-project`, D10).
- **Тести** — `tests/setup.ts`: jest-dom і MSW `setupServer` з
  `onUnhandledFrame: 'error'` (жодних справжніх запитів з тестів). TMDB за
  замовчуванням відповідає фікстурами (`tests/msw/tmdb.ts`); тест перекриває
  його через `server.use(...)` — спеціальний обробник ставити першим.
  `vitest.config.ts` задає тестовий env (`test.env`).

## Дані (TMDB)

Шар даних — `src/tmdb/` (зміна `tmdb-data-layer`, вимоги — spec `tmdb-data`).
Сторінки не ходять у TMDB самі: вони беруть `xQueryOptions(...)` і отримують
готову view model.

- **Розріз `x.ts` / `x.server.ts`** (домени: `lists`, `search`, `media`, `tv`,
  `person`, `organization`):
  - `x.ts` (ізоморфний, імпортують роути) — zod-схема входу, server fn
    `createServerFn().validator(input).handler(({ data }) => loadX(data))`,
    `xQueryOptions(input)`;
  - `x.server.ts` — `loadX(input)`: `fetchTmdb` + схема + `ensurePageInRange`
    для сторінок + `cacheFor(клас)`. Тип входу — `import type` з `x.ts`.
- **Один `queryOptions` на операцію:** `queryKey: ['tmdb', '<операція>', input]`
  (мова в `input`; у відгуків мови немає), `queryFn: ({ signal }) => getX({ data: input, signal })`,
  `staleTime` з `FRESHNESS`. `loader` → `context.queryClient.ensureQueryData(opts)`,
  компонент → `useSuspenseQuery(opts)` (приклад — `src/routes/index.tsx`).
- **Ядро:** `fetch.server.ts` — `fetchTmdb(path, { schema, locale?, params? })`,
  єдиний вихід у TMDB (таймаут 8 с, 404 → `notFound()`, інше → `TmdbError`, не
  за схемою → 502); `input.ts` — `page`, `locale`, `id`, `seasonNumber`,
  `MAX_PAGE`; `intl.server.ts` — назви країн і мов мовою сторінки.
- **Схеми** — `src/tmdb/schemas/`: лише поля, які показуємо, `.transform()` у
  camelCase view model; «невідомо» (`""`, `0`) → `null` через примітиви
  (`text`, `date`, `positiveOrNull`, `score`). Типи — `z.output<…>`, ручних
  типів немає. Ключ картки — `${media}-${id}`.
- **Свіжість** — `freshness.ts`, одна таблиця для `staleTime` і CDN
  (`cache.server.ts`, заголовок `Netlify-CDN-Cache-Control`; документ
  кешується за найкоротшим класом):

  | Клас | Операції | Клієнт | CDN `s-maxage` |
  |---|---|---|---|
  | `list` | списки, тренди, люди, hero | 1 год | 3600 |
  | `details` | деталі, рекомендації, схожі, відгуки, сезон, епізод, людина, організація | 1 доба | 86400 |
  | `search` | пошук, прев'ю | 5 хв | `no-store` |

- **Додати операцію:** схема входу й server fn у `x.ts` → `loadX` у
  `x.server.ts` → схема відповіді в `schemas/` → тест `x.test.ts` (MSW на
  фікстурах, `vi.mock('./cache.server')`). Новий запит до TMDB — додай його в
  `scripts/record-tmdb-fixtures.ts`, перезапиши фікстури й допиши схему в
  `src/tmdb/schemas/fixtures.test.ts`.
- **Фікстури** — `tests/fixtures/tmdb/*.json` + маніфест `index.json`,
  `lookup.ts` зіставляє шлях, `language` і `append_to_response`. Ті самі
  фікстури — для MSW у Vitest і для мока e2e. `fixtures.test.ts` ловить дрейф
  TMDB після перезапису.

## Мова (Paraglide)

Зміна `i18n-routing`, вимоги — spec `i18n`. en — без префікса (`/movies`),
uk — `/uk/movies`; шляхи однакові.

- **Мова лише з URL.** Стратегія `['url', 'baseLocale']` (`paraglide.options.ts`)
  — без cookie й `Accept-Language`, тож middleware не ставить `Vary`, і CDN
  кешує документ за адресою. Не додавати інших стратегій.
- **Межа:** `src/server.ts` — `paraglideMiddleware` (307 з неканонічних адрес
  `/en/x`, `/UK/x`, `/uk/` для `Sec-Fetch-Dest: document`; мова запиту в
  AsyncLocalStorage); `src/lib/localeRewrite.ts` — `rewrite` роутера: роути
  канонічні, без `$locale`, а `<Link to="/movies">` на uk-сторінці сам дає
  `/uk/movies`. Хендлеру йде оригінальний `request`.
- **`getLocale()`** (`@/paraglide/runtime`) — лише в момент виклику: у `loader`,
  компоненті, `head()`. **Ніколи на рівні модуля** — на сервері модуль один на
  всі запити, і мова першого запиту «замерзла» б для всіх (приклад фабрики —
  `popularMovies()` у `src/routes/index.tsx`).
- **Server fn отримують мову входом**, а не з контексту: клієнт кличе їх на
  `/_serverFn/...` без префікса, тож `getLocale()` у handler'і дає `en`.
  `x.server.ts` ніколи не кличе `getLocale()`.
- **Тексти** — `m.<ключ>()` з `@/paraglide/messages`, без провайдера й хуків;
  іншою мовою — `m.x({}, { locale: 'uk' })`. Ключі `snake_case` з префіксом
  області: `nav_`, `page_`, `section_`, `field_`, `filter_`, `action_`,
  `a11y_`, `media_`, `label_`, `placeholder_`, `status_`, `tab_`, `count_` (плюрали),
  `department_`, `show_type_`, `episode_type_`, `video_type_` (підписи TMDB).
- **Форматування** — `src/lib/format.ts`: `formatDate`, `formatYear`,
  `formatDateTime` (`Europe/Kyiv`), `formatRuntime`, `formatMoney` (USD без
  копійок), `formatNumber`, `formatScore`; `null` → `null`. Власного `Intl` чи
  `toLocaleString` у компонентах не писати — сервер і браузер мусять дати той
  самий рядок. **Підписи TMDB** (відділ, тип шоу, епізоду, відео) —
  `src/lib/tmdbLabels.ts`; невідоме значення — як є.
- **`og:url` і `og:locale`** задає лише корінь (`head({ matches })`); дочірні
  роути їх не передають у `seo()`.
- **Згенероване:** `src/paraglide/` — поза git і ESLint. `yarn i18n:compile`
  (`scripts/compile-messages.ts`) — у `postinstall` і на початку `yarn check`;
  під `yarn dev` і Vitest компілює плагін. Розкладка: модуль на повідомлення
  (збірка, tsc), а `yarn dev` — модуль на мову (`vite.config.ts`), щоб браузер
  не вантажив кожне повідомлення окремо.
- **Додати повідомлення:** ключ в **обидва** `messages/en.json` і
  `messages/uk.json` з тими самими параметрами → `yarn i18n:compile` (або
  dev/test перекомпілюють) → `m.key()`. Кількість — варіанти inlang
  (`count_votes` — зразок): в uk усі форми `one/few/many/other`, число
  форматується всередині (`{countText}`). `src/lib/messages.test.ts` ловить
  розбіжність ключів, параметрів і форм плюрала.
- **Тести:** у node-тестах мову передають явно; компоненту з роутером і мовою —
  `renderAtUrl(ui, url)` з `tests/unit/router.tsx`.

## Shell і UI kit

Зміна `app-shell-design-system`, вимоги — specs `app-shell` і `ui-kit`; дизайн —
канвас «Filmoteka Redesign» (дошки `Cards`, `Movies`, `NotFound`, `Error`,
`Loading`; відхилення — design.md зміни, «Відхилення від дошок»).

- **Shell** — `src/components/shell/`, рендерить `RootDocument` у `__root.tsx`:
  `Header` (меню — `navItems.ts`, активність через `<Link activeOptions>`, без
  власного порівняння шляхів), `TabBar` (mobile), `Footer`, `ScrollToTop`,
  `ProgressBar` (`useRouterState`). Shell без даних — він живе й на 404 та
  помилках.
- **Сторінки станів** — там само: `NotFoundPage`, `ErrorPage`, `PendingPage`
  (`ReelBackdrop` + `StateLayout` — декор 404 і помилки). Підключені двічі: у
  корені (`notFoundComponent`, `errorComponent`) і в `createRouter`
  (`defaultNotFoundComponent`, `defaultErrorComponent`, `defaultPendingComponent`).
  Роут сторінки власних станів не пише — `notFound()` з даних сам дає 404.
- **UI kit** — `src/components/ui/`: `Button`/`ButtonLink`/`IconButton`/`IconLink`
  (класи — `classes.ts`: `buttonClasses`, `iconButtonClasses`, `CONTAINER` —
  контейнер контенту 1280), `Badge`, `ImageBadge`, `Skeleton`, `Spinner`,
  `Breadcrumbs`, `PageHeading`, `Pagination`, `SearchParamTabs`, `TmdbImage`. Іконки —
  `src/components/icons/` (inline SVG, `aria-hidden`).
- **Картки** — `src/components/cards/`: `MediaCard`, `PersonCard`, `PersonTile`,
  `MultiCard` (змішані списки), `CardGrid`, `CardGridSkeleton`; ряд-карусель —
  `CardRow` (`src/components/ui/`). **Сторінки не пишуть своїх карток, сіток і
  рядів** — беруть ці. Доступне ім'я картки — текст
  посилання (назва + мета + рейтинг), тому `alt=""` у постера.
- **Картинки TMDB** — лише через `TmdbImage` / `src/lib/tmdbImage.ts`
  (`srcset` з ширин свого типу, без `original`); `sizes` — константи
  `src/lib/imageSizes.ts`. Перший ряд сітки — `priority`.
- **Рух** — переходи тривають 0.25 s (`--default-transition-duration` в `@theme`:
  його беруть `transition`, `transition-*` і `poster-lit`; `duration-*` у
  компонентах не писати, виняток — поворот кільця hero, 0.8 s);
  анімації з `@theme` (`animate-shimmer/reel/progress/drift/film/fly`);
  `prefers-reduced-motion: reduce` вимикає все одним правилом у `@layer base`,
  тож у компонентах `motion-reduce:` потрібен лише там, де стан без анімації
  має виглядати інакше (лінія прогресу).
- **e2e-роути** `src/routes/e2e-titled.tsx` і `e2e-missing.tsx` — опори для
  тестів shell, станів і списків; не видаляти.

## Сторінки списків

Зміна `page-lists`, вимоги — spec `list-pages` і ui-kit «Filter tabs».
Movies, TV Shows, People, Trending (`/trending` — без пункту в меню).

- **Патерн роуту** (зразок — `src/routes/movies/index.tsx`, його писав
  користувач; наступні сторінки повторюють):
  - `validateSearch: z.object({ … .default(…) })` — zod-схема напряму;
    переліки — з `src/tmdb/lists.ts` (`MOVIE_LIST_TYPES`, `TV_LIST_TYPES`,
    `TRENDING_TYPES`, `TRENDING_TIMES`), `page` — з `@/tmdb/input`. Не
    `.catch()` — він тихо показав би інший список;
  - `search: { middlewares: [ stripSearchParams({ …дефолти }) ] }` — значення
    за замовчуванням і `page: 1` не потрапляють у жодне посилання;
  - `onError: notFoundOnInvalidSearch` (`src/lib/listSearch.ts`) — невалідний
    search → 404. `notFound()` усередині `validateSearch` не працює: роутер
    загортає його в `SearchParamError`;
  - `loaderDeps` — рівно те, що читає `loader`; без нього зміна search не
    перезапускає `loader`;
  - фабрика опцій з `getLocale()` у момент виклику → `loader` →
    `ensureQueryData`, компонент → `Route.useLoaderDeps()` → `useSuspenseQuery`;
  - `head: ({ match })` — з `match.search` (адреса), не з `loaderDeps`;
    заголовок — `listTitle(розділ, [ фільтри ], page)` (`src/lib/listTitle.ts`),
    опис = підзаголовок списку.
- **Вигляд** — `src/components/lists/`: `ListLayout` (крихти, h1, підзаголовок,
  слот фільтрів, сітка, пагінація), `MediaListPage` (Movie і TV, конфіг
  `MEDIA_LISTS` у `mediaLists.ts`), `TrendingPage` (`TRENDING_LISTS` у
  `trendingLists.ts`, `MultiCard`). Тексти в конфігах — функції `m.*`, не рядки.
- **`SearchParamTabs`** (`src/components/ui/`) — фільтр-посилання на один
  search param: `to="."`, скидає `page`, інші params лишає. Поточний — за
  пропом `value`, а не за активністю `<Link>` (`activeOptions: { exact: true }`
  лише вирівнює позначку роутера). База — чипи mobile (`edge-fade` з `app.css`),
  `md:` — сегменти в «пігулці».
- **`FIRST_ROW`** (`src/components/cards/grid.ts`) — перший ряд сітки з `priority`.
- **e2e** — `tests/e2e/lists.spec.ts`; посилання «Invalid movie list» в
  `/e2e-titled` — для клієнтського переходу на `/movies?type=550`.

## Головна

Зміна `page-home`, вимоги — spec `home-page`, ui-kit «Card row», document-shell
«Title template». Компоненти — `src/components/home/`.

- **Роут** `src/routes/index.tsx`: фабрика `homeQueries()` (hero + три тренди,
  мова в момент виклику) → `loader` з чотирма `ensureQueryData` паралельно →
  чотири `useSuspenseQuery` → `HomeHero` + `TrendingRows`. `head` — лише опис;
  заголовок — назва сайту від `seo()`.
- **Спільний кеш з `/trending`:** вхід трендів (`type: 'all'`, `page: 1`) — рівно
  той, що будує `/trending`, тож «Show all» не робить запиту. Людей з рядів
  фільмів прибирає `TrendingRows`, а не сервер — не розщеплювати ключ.
- **Стан hero** — `useHeroCarousel({ total, canAutoplay })` (писав користувач):
  необмежена `position` (кільце крутиться на −36° · position), `index` =
  `mod(position, total)`, автокрок — один `setTimeout` в ефекті з залежністю
  від `position`, `lastChange` для live-області. Поточний фільм — не в адресі.
- **`canAutoplay`** у `HomeHero` = не reduced motion · hero на екрані · вкладка
  видима · немає фокуса з клавіатури (`:focus-visible`) всередині hero.
  Браузерні хуки — `src/lib/hooks/` (`useReducedMotion`, `useInView`,
  `useDocumentVisible`, `useSyncExternalStore` де можна); перевикористовувати.
- **`PosterRing`** — CSS-3D-кільце (10 слотів над 20 фільмами, `ringSlots`),
  декоративне (`aria-hidden`, без кліків); у зміні 13 стане fallback'ом
  R3F-сцени з тими самими пропсами. Шари світла — утиліти `beam` / `motes` /
  `pool` (`--clip` — форма променя), анімації `animate-sway` / `animate-dust`.
- **Висота hero від md — рівно 440** (`md:h-110`), щоб ряди під ним не
  стрибали: h1 — `hero-title` (56 → 88 px плавно, до 3 рядків), опис —
  `fit-lines` (обрізка по цілих рядках у висоту, що лишилась; «…» — число
  рядків у `--fit-lines` від хука `useFitLines`, який тримає висоту обгортки
  опису, як без JS). Обидві утиліти — в `app.css`; решта блоків hero —
  `shrink-0`. Mobile — висота за вмістом, опис до 5 рядків (`fit-lines-max-5`);
  хедер на дошках лежить поверх сторінки, тож їхні відступи hero рахуються мінус 60.
- **Автопрокрутка hero** стоїть, щойно кільце почало ховатися під хедер
  (`useInView` з `threshold` / `rootMargin`): на mobile крок змінює висоту hero.
- **Live-область hero** — `aria-live` `off`, після дії користувача `polite`;
  кнопки поза нею. Керування hero і стрілки `CardRow` — лише після
  `useHydrated()`: без JS їх немає, ряди гортаються браузером.
- **`CardRow`** — scroll-snap + `scrollBy` на одну картку (з проміжком) + `IntersectionObserver`
  на крайніх `li` для стану стрілок; `variant` `media` (5 на desktop,
  `card-row-5`) чи `people` (6, `card-row-6`), mobile — 128 px.
- **Тести:** jsdom-стаби `tests/unit/intersectionObserver.ts`,
  `tests/unit/resizeObserver.ts`, `tests/unit/matchMedia.ts`; hero в RTL — фільми з `loadHomeHero` на MSW
  (`vi.mock('@/tmdb/cache.server')`). e2e `tests/e2e/home.spec.ts` — автопрокрутка
  через `page.clock` (пауза після гідратації, далі `runFor`). Опора головної в
  інших e2e — `data-testid="home-hero"`. **Playwright WebKit на macOS не
  рендерить `preserve-3d`** — кільце в Safari звіряти вручну.

## Сторінки деталей

Зміна `page-movie-tv-details`, вимоги — spec `media-details-page`, ui-kit
«Expandable text», «Section tabs», «Video previews and player», «Person rows»;
дошки `Detail`, `TVShow`, `MobileDetail`, `MobileTV`, `VideoModal`.
`/movies/$id` і `/tv-shows/$id` — один `MediaDetailsPage`
(`src/components/details/`), роути відрізняються лише `media`.

- **Роут** (зразок — `src/routes/movies/$id.tsx`, його писав користувач):
  - `params: { parse, stringify }` — `parseId` (`src/lib/routeParams.ts`) кидає
    `notFound()` на не-число, `0` і ведучі нулі (одна адреса на тайтл).
    `notFound()` з `parse` роутер не загортає, тож `onError` не потрібен;
  - `loader` — **паралельно** три запити `detailsQueries(media, id)`: деталі й
    тренди — `ensureQueryData` (кидають: без них сторінки чи CDN-класу
    немає), відгуки — `prefetchInfiniteQuery` (не кидає: помилка лишається в
    кеші, сторінка без Reviews). Повертає деталі;
  - `head({ loaderData })` — `loaderData` буває `undefined` (loader кинув),
    тоді `{}`; preload постера з тими самими `HERO_POSTER_SIZES`.
- **Без стрімінгу** (D2): усе в HTML, документ кешується CDN за найкоротшим
  класом (тренди — `list`). Відгуки сторінка читає `useInfiniteQuery` без
  Suspense: `hasReviews` = успіх + `visibleReviews(data)` не порожній — **одна
  умова** і для секції, і для пункту табу.
- **`detailsQueries(media, id)`** — фабрика (мова в момент виклику): `details`,
  `trending` (вхід рівно як у `/trending?type=…` — «All trending … today» без
  запиту), `reviews` (без мови: en і uk ділять запис).
- **Таби** — `detailsSections(details, reviewsTotal)` (`sections.ts`) з тих
  самих умов, що й рендер секцій; секція — `DetailsSection` (`id`-якір +
  `scroll-mt` під липкі хедер і таби).
- **«Load more»**: Recommendations — `recommendationsInfiniteQueryOptions(input,
  first)`, перша сторінка з деталей як `initialData` +
  `initialDataUpdatedAt` = `dataUpdatedAt` деталей (свіжість від деталей, а не
  від монтування); Reviews — `reviewsInfiniteQueryOptions`, по 6 поверх
  сторінок TMDB по 20. Низ обох — `LoadMore`: помилка дотягування
  (`isFetchNextPageError`) не ховає показане, повтор — `fetchNextPage()`, не
  `refetch()`. Дублі між сторінками — геть за `key`.
- **UI kit, нове**: `Modal` (нативний `<dialog>` + `showModal()`),
  `ExpandableText` (`line-clamp` + `ResizeObserver`; без JS `<noscript>`-стиль
  кореня знімає обрізання з `[data-expandable]` — і приховування з
  `[data-collapsible]`: Crew згорнутий утилітою `crew-folded` до першого ряду
  відділів по три людини, одна «Show more»), `SectionTabs` (якорі +
  `navigate` з `hashScrollIntoView`, поточний — `IntersectionObserver`),
  `PersonRow`, `VideoPreview` (без JS — посилання на YouTube), `SectionTitle`.
  Попап організації — `popover="auto"` + `@floating-ui/dom`, дані — після
  першого відкриття.
- **Тести:** server fn у Vitest не працюють — тест, що рендерить infinite-запит,
  підміняє його `queryFn` на `load*` (`vi.mock('@/tmdb/media')`, зразок —
  `Reviews.test.tsx`). e2e — `tests/e2e/details.spec.ts`; сценарії мока TMDB —
  `tests/e2e/tmdb-mock/scenarios.ts` (`REVIEWS_FAIL_ID`: деталі 550, відгуки
  500); посилання «Invalid movie id» і «Missing TV show» в `/e2e-titled` — для
  клієнтських 404.

## Сторінки схожих

Зміна `page-similar`, вимоги — spec `similar-page`; дошки `Similar`, `SimilarTV`,
`MobileSimilar`, `MobileSimilarTV`. `/movies/$id/similar` і
`/tv-shows/$id/similar` — один `SimilarPage` (`src/components/similar/`).

- **Роут** (зразок — `src/routes/movies/$id_.similar.tsx`, його писав
  користувач): невкладений (`$id_`), `params` — `parseId`; search — як на
  списках (`page.default(1)` + `stripSearchParams` + `notFoundOnInvalidSearch`
  + `loaderDeps: { page }`); `loader` — **паралельно** деталі й схожі, потім
  `notFound()` за даними: `!hasSimilar` (та сама умова, що ховає кнопку Similar
  на деталях) або порожня сторінка; `head` — `listTitle(…, [ назва ], page)` з
  `loaderData` і `match.search`.
- **`similarQueries(media, id, page)`** — фабрика (мова в момент виклику);
  вхід деталей — рівно як у `detailsQueries`, тож запис кешу спільний (O5):
  перехід деталі ↔ схожі не запитує деталі вдруге. Тест фабрики звіряє ключі.
  Не розщеплювати.
- **`SimilarTitleCard`** — уся картка одне посилання на деталі (`alt=""` у
  постера й фону); фон — розмитий бекдроп `w300`, без бекдропа — `bg-panel`;
  розмітка одна, «Back to …» переїжджає праворуч від `md`. h1 —
  `SectionTitle as="h1"` (48 / 42 / 32).
- **Тести:** e2e `tests/e2e/similar.spec.ts`; сценарій мока `SIMILAR_NONE_ID`
  (деталі 550 з порожнім `similar`) і посилання «Movie without similar» в
  `/e2e-titled`. Фікстури схожих 550 — дві сторінки: `lookup` спершу бере
  запис саме цієї `page`, інакше будь-який запис ресурсу. Запити server fn в
  e2e розрізняє назва експорту в id (`/_serverFn/<base64 JSON>`, лише dev);
  preload за наміром (hover карток) запитує деталі **інших** id — фільтруй за id.

## Сторінка сезону

Зміна `page-season-episode-modal`, вимоги — spec `season-page`; дошки `Season`,
`MobileSeason`, `EpisodeModal*`, `MobileEpisodeModal*`. Компоненти —
`src/components/season/`.

- **Роут** `src/routes/tv-shows/$id_.season.$season.tsx` (його писав
  користувач): невкладений (`$id_`), `params` — `parseId` / `parseSeason`
  (сезон 0 — Specials, ведучі нулі — 404). `?episode` — **стан модалки**, а не
  фільтр: `z.int().positive().optional()` без значення за замовчуванням +
  `notFoundOnInvalidSearch`; `loaderDeps: { episode }`; `loader` — паралельно
  сезон і (якщо є) епізод через `seasonQueries(id, season, episode?)`.
  Невідомий епізод — 404 від самого запиту. `head` — «<епізод> — <шоу>:
  <сезон>», тож `<title>` іде за модалкою.
- **`useEpisodeNavigation()`** → `{ episode, openOptions(n), stepOptions(n),
  close() }`. Відкриття карткою — push з `state.episodeFromSeason` (тип —
  `HistoryState` у `src/router.tsx`), крок — replace з тією ж позначкою,
  закриття — `history.back()` з позначкою або replace на адресу без `episode`
  без неї (пряма адреса). Скрізь `resetScroll: false`. Back після кроків
  закриває модалку, а не гортає епізоди. Не замінювати на `useState` чи
  `useCanGoBack()`: позначка мусить пережити оновлення й Back/Forward.
- **Вигляд:** `SeasonPage` = `SeasonHero` → `EpisodeGrid` (`EpisodeCard`, перші
  `EPISODE_FIRST_ROW` = 4 з `priority`) → `EpisodeDialog`, лише коли
  `episode` є (без нього `<dialog>` у DOM немає). Поточна картка —
  `data-current`.
- **`EpisodeDialog`** — `Modal size="tall"`; стрілки — `IconLink` зі
  `stepOptions`, на краях — неактивна `IconButton` (фокус переходить на
  протилежну); лічильник — позиція в `season.episodes`; `busy` (`aria-busy` +
  приглушення) поки роутер вантажить інший епізод. Таб — `useState`, при кроці
  лишається, якщо в новому епізоді він є. Крок довший за `defaultPendingMs`
  показує `PendingPage` замість сторінки (design.md, Risks).
- **`Modal`** (`src/components/ui/`): `size` `fit` | `tall`; з сервера
  приходить з атрибутом `open` (немодальний, вигляд —
  `dialog[open]:not(:modal)` в `app.css`), після гідратації — `showModal()`;
  «Close» — `<form method="dialog">`, тож закривається й без JS; `onClose` —
  лише закриття користувачем, не пропом.
- **Таби модалки** — `EpisodeTabs`, ARIA tabs (roving `tabIndex`, ←/→/Home/End,
  неактивні панелі `hidden`); список — чиста `episodeTabs()` у
  `episodeTabList.ts` (не `episodeTabs.ts`: на macOS `./EpisodeTabs` знаходив би
  його). Без JS `NO_SCRIPT_CSS` ховає `[role=tablist]` у `[data-tabs]` і
  показує всі панелі — правило в `@layer base` з `!important`, бо preflight
  ховає `[hidden]` так само. Media монтується лише в активній панелі: відео
  (`VideoPreview playing` → `YouTubePlayer` на місці прев'ю) зупиняється при
  перемиканні таба й кроці.
- **e2e** — `tests/e2e/season.spec.ts` (фікстури: сезон 1, повні епізоди 1 і 2;
  епізоду 3 немає). Посилання «Missing season» і «Invalid episode» в
  `/e2e-titled` — для клієнтських 404. Перед другим `goto` поспіль чекай
  `networkidle`: WebKit інакше рве перехід `replaceState` старої сторінки.

## Сторінка людини

Зміна `page-person`, вимоги — spec `person-page`; дошки `Person`, `MobilePerson`,
`PersonGallery`. Компоненти — `src/components/person/`.

- **Роут** `src/routes/people/$id.tsx`: `params` — `parseId` (`id` — число і в
  картках людей); `loader` — **паралельно** людина й тренди дня, обидва
  `ensureQueryData` через `personQueries(id)` (вхід трендів — рівно як у
  `/trending?type=person` і на головній, O6 — не розщеплювати); `head` — з
  `loaderData`, preload фото `kind: 'profile'`. `<PersonPage key={ id } />`:
  перехід між людьми — той самий роут, і без `key` позиція кільця й розгорнуті
  відділи дісталися б наступній людині.
- **Спільне з деталями:** `HeroPoster` (`kind="profile"`, `fallback` — ініціали),
  `TextWithFacts` (розклад Overview і Biography), `Fact.wide` — рядок фактів на
  всю ширину; `personFacts` повертає ті самі `Fact[]`.
- **Фільмографія** — `filmographyGroups(person)`: відділ, яким людина відома →
  Acting → решта за кількістю. У DOM 12 рядків відділу, «Show more» монтує решту
  (`credit-lazy` — `content-visibility`, тож обводка фокуса `CreditRow` —
  всередину). Не CSS-згортання, як у Crew: рядків бувають сотні (O16). Без JS
  решта — другим списком у `<noscript>`. Списки — fallback карти кар'єри зміни 15.
- **Галерея** — ряд чи кільце за `galleryRowFrom(count)` (3 / md 5 / lg 6 / xl 8);
  колонки `PhotoRow` — ті самі числа. Для 4–8 фото в HTML обидва вигляди, зайвий
  ховає CSS (ширини сервер не знає); без JS обидва ховає `NO_SCRIPT_CSS`
  (`[data-photo-ring]`, `[data-photo-row]`), а всі фото — у `<noscript>`.
- **`PhotoRing`** — увігнуте CSS-3D-кільце (`--photo-step/radius/depth`), стан —
  `useHeroCarousel({ canAutoplay: false })`, слоти — `ringWindow` (11 позицій,
  ключ — необмежена позиція, а не номер слота, як у `ringSlots`). Залишок для
  від'ємних — `src/lib/mod.ts`, один на всі каруселі.
- **e2e** — `tests/e2e/person.spec.ts`; `PERSON_SIX_PHOTOS_ID` — перша людина
  трендів дня з шістьма фото (на неї веде «Trending today»); посилання «Missing
  person» в `/e2e-titled`. WebKit на macOS не фокусує кнопку кліком миші — фокус
  перевіряти з клавіатури.

## Код

- 4 пробіли, `;`, одинарні лапки, пробіли всередині `{ }` і `[ ]` — це ловить ESLint.
- Компоненти — `export default function`; пропси — `type Props`, читаються як
  `props.x`, без деструктуризації.
- Імпорти: зовнішні → `@/` → відносні, порожній рядок між групами, за алфавітом
  (ESLint `import/order` + `sort-imports`).
- Два правила, яких ESLint **не** ловить — скіл `tailwind-format`
  (`.claude/skills/tailwind-format/`):
  1. Класи групуються по брейкпоінтах: плаский `className` — поки всі класи з
     однієї групи; інакше `cn([…])`, рядок на групу, порядок база → `max-*` →
     `sm` → `md` → `lg` → `xl` → `xxl`.
  2. Стрілка, що нічого не повертає, має блокове тіло.

  Ревізія: `node .claude/skills/tailwind-format/scripts/scan_classnames.mjs src`
  (і `scan_cn_order`, `scan_values`, `scan_arrows`).
