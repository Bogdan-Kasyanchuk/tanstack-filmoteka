# Filmoteka — TanStack Start

Каталог фільмів, серіалів і персон на TMDB API. Перепис `next-filmoteka` на
TanStack Start + Tailwind v4 + React Three Fiber. Проект водночас навчальний:
частину задач пише користувач (👤 у `tasks.md`) — їх не реалізовувати, поки
він сам не попросить; Claude дає червоний тест, підказки й рев'ю.

Мета, стек, конвенції, режим роботи — `openspec/config.yaml` (поле `context`).
Порядок змін, реєстр багів і оптимізацій — `openspec/handoffs/migration-master-plan.md`.
Робота йде змінами openspec: `/opsx:propose` → `/opsx:apply` → `/opsx:archive`.

## Ощадливе читання

Прочитане лишається в контексті до кінця сесії, тож читай рівно стільки, скільки треба.

- Спершу `grep -n`, потім потрібний діапазон (`sed -n`, Read з `offset`/`limit`).
  Цілком — лише файл, який правиш, або короткий.
- Вивід, який Claude Code зберіг у `tool-results/`, цілком не відкривати:
  звузити команду або шукати в збереженому файлі.
- `openspec/changes/archive/` — лише `grep` за конкретним рішенням. Чинні вимоги —
  в `openspec/specs/`, план — потрібний розділ `migration-master-plan.md`.
- Канвас дизайну — лише дошки поточної зміни; `list_files` і `SKILL.md` — не
  більше разу на сесію. Завантажену дошку шукати `grep` у файлі на диску.
- Довгі виводи (тести, e2e, збірка) — через `tail` або `grep` за помилками.
- Не перечитувати файл, який уже є в контексті й не змінився.
- Етапи зміни (`propose`, `apply`, `archive`) — в окремих сесіях: наприкінці
  етапу запропонуй користувачу `/clear`. Усе, що потрібно далі, має бути в
  `openspec/changes/<зміна>/`.

## Команди

```bash
yarn dev            # dev-сервер на :3000 (SSR, емуляція Netlify); потрібен .env — див. .env.example
yarn build          # продакшн-збірка: dist/client + функція в .netlify/v1/functions
yarn preview        # перегляд збірки
yarn check          # i18n:compile + lint + typecheck + test — критерій готовності зміни
yarn lint           # ESLint 9 flat (lint:fix — з автоправками)
yarn typecheck      # tsc --noEmit
yarn test           # Vitest: *.test.ts — node, *.test.tsx — jsdom (test:watch — у режимі стеження)
yarn test:e2e       # Playwright: прогрів → chromium, webkit, mobile 390×844 → build; сам піднімає yarn dev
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
  дочірні роути — лише `title`. Картинка прев'ю — `public/og.jpg` (1200×630, до 200 KB).
- **`head()` ізоморфний** — при клієнтській навігації він виконується в
  браузері. Серверні значення (`APP_URL`) приходять у нього через
  `createServerFn` → `loader` → `head({ loaderData })`, а не читанням env.
- **Env** — `src/env.server.ts` (zod): `TMDB_API_KEY`, `APP_URL`, необов'язковий
  `TMDB_API_URL` (за замовчуванням `https://api.themoviedb.org/3`; лише для
  моку в e2e — у `.env` і на Netlify не задавати). Суфікс
  `.server.ts` — захист: import protection Start не пускає такі файли в
  клієнтський бандл (build падає). `src/server.ts` імпортує env першим, а
  плагін у `vite.config.ts` перевіряє його на старті `yarn dev`.
  `tests/e2e/secrets.spec.ts` шукає ключ у `dist/client` — у своєму проєкті
  Playwright `build`, що йде після решти: збірка переписує `src/paraglide`, і
  dev-сервер перезавантажував би сторінки паралельних тестів. Окремо —
  `yarn test:e2e secrets --no-deps`.
- **Бюджет коду** — `tests/e2e/budget.spec.ts`, теж у проєкті `build` (один потік:
  обидва файли переписують `dist/client`): gzip спільного коду ≤ 180 KB, карти
  кар'єри ≤ 225, сцени 404 ≤ 1040. Лише він — `yarn test:e2e budget --no-deps`;
  граф чанків — `tests/unit/chunkGraph.ts`.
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
- **Прогрів e2e** — проєкт `warmup` (`tests/e2e/warmup.setup.ts`): відкриває кожен
  роут раз, інакше перші тести на холодному dev-сервері не дочікуються
  гідратації за 5 с. Новий роут — додай туди. З `--no-deps` прогріву немає.
- **Доступність у e2e** — `a11y.spec.ts` (axe, WCAG 2.2 AA) і `contrast.spec.ts`
  (пікселями, з білою картинкою замість усіх: поверх картинки axe контрасту не
  рахує). Нова сторінка — рядок у `PAGES` обох файлів.

## Дані (TMDB)

Шар даних — `src/tmdb/` (зміна `tmdb-data-layer`, вимоги — spec `tmdb-data`).
Сторінки не ходять у TMDB самі: вони беруть `xQueryOptions(...)` і отримують
готову view model.

- **Розріз `x.ts` / `x.server.ts`** (домени: `lists`, `search`, `media`, `tv`,
  `person`, `organization`):
  - `x.ts` (ізоморфний, імпортують роути) — схема входу на `zod/mini`, server fn
    `createServerFn().validator(input).handler(({ data }) => loadX(data))`,
    `xQueryOptions(input)`;
  - `x.server.ts` — `loadX(input)`: `fetchTmdb` + схема + `ensurePageInRange`
    для сторінок + `cacheFor(клас)`. Тип входу — `import type` з `x.ts`.
- **Один `queryOptions` на операцію:** `queryKey: ['tmdb', '<операція>', input]`
  (мова в `input`; у відгуків мови немає), `queryFn: ({ signal }) => getX({ data: input, signal })`,
  `staleTime` з `FRESHNESS`. `loader` → `context.queryClient.ensureQueryData(opts)`,
  компонент → `useSuspenseQuery(opts)` (приклад — `src/routes/index.tsx`).
- **`zod/mini` у браузері:** схеми входу в `x.ts` і `validateSearch` роутів —
  `import * as z from 'zod/mini'` (`z._default(…)`, `.check(z.minimum(1))`); повний
  `zod` — лише в `schemas/`, `*.server.ts` і тестах, решті забороняє ESLint.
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
  власного порівняння шляхів; кнопка пошуку — `SearchTrigger`), `TabBar`
  (mobile), `Footer`, `ScrollToTop`, `ProgressBar` (`useRouterState`). Shell без даних — він живе й на 404 та
  помилках.
- **Перехід між сторінками** — `RouteAnnouncer`: на `onRendered` переносить фокус на
  `#top` і оголошує `document.title`; правила — чиста `pageChangeResponse`
  (`pageChange.ts`). Нова сторінка нічого для цього не робить. Сторінка, що
  оголошує свої зміни сама, має `role="status"` у `main` (пошук). `SkipLink` —
  перше посилання документа, веде на `<main id="content">`.
- **Сторінки станів** — там само: `NotFoundPage`, `ErrorPage`, `PendingPage`
  (`StateLayout` з пропом `backdrop`: помилка — плоский `ReelBackdrop`, 404 —
  `LostReel`, той самий декор, що оживає в 3D (`scenes.md`); числа обох —
  `reelLayout.ts`). Підключені двічі: у
  корені (`notFoundComponent`, `errorComponent`) і в `createRouter`
  (`defaultNotFoundComponent`, `defaultErrorComponent`, `defaultPendingComponent`).
  Роут сторінки власних станів не пише — `notFound()` з даних сам дає 404.
- **UI kit** — `src/components/ui/`: `Button`/`ButtonLink`/`IconButton`/`IconLink`
  (класи — `classes.ts`: `buttonClasses`, `iconButtonClasses`, `CONTAINER` —
  контейнер контенту 1280), `Badge`, `ImageBadge`, `Skeleton`, `Spinner`,
  `Breadcrumbs`, `PageHeading`, `Pagination`, `SearchParamTabs`, `CountTabs`, `TmdbImage`,
  `Modal`, `ModalStepper`. Іконки —
  `src/components/icons/` (inline SVG, `aria-hidden`).
- **Картки** — `src/components/cards/`: `MediaCard`, `PersonCard`, `PersonTile`,
  `MultiCard` (змішані списки), `CardGrid`, `CardGridSkeleton`, `RowFrame` (рядок-
  посилання з картинкою 44: фільмографія, попап пошуку); ряд-карусель —
  `CardRow` (`src/components/ui/`). **Сторінки не пишуть своїх карток, сіток і
  рядів** — беруть ці. Доступне ім'я картки — текст
  посилання (назва + мета + рейтинг), тому `alt=""` у постера.
- **Картинки TMDB** — лише через `TmdbImage` / `src/lib/tmdbImage.ts`
  (`srcset` з ширин свого типу, без `original`); `sizes` — константи
  `src/lib/imageSizes.ts`. Перший ряд сітки — `priority`.
- **Затемнення й затухання країв** — S-кривою, а не лінійним градієнтом (рішення
  користувача 2026-12-18): `soft-shade` (колір, напрям і межі — змінні `--shade-*`),
  `edge-fade` — рядки, що гортаються, `ring-fade` — кільце фото (`app.css`).
- **Текст поверх картинки TMDB** — контраст 4.5:1 і на білому кадрі: `text-text/80`
  замість `text-muted`, затемнення щонайменше 0.75 під самим текстом
  (`EpisodeCard`), у крихт — проп `overImage`.
- **Рух** — переходи тривають 0.25 s (`--default-transition-duration` в `@theme`:
  його беруть `transition`, `transition-*` і `poster-lit`; `duration-*` у
  компонентах не писати, виняток — поворот кільця hero, 0.8 s);
  анімації з `@theme` (`animate-shimmer/reel/progress/drift/film/fly`);
  `prefers-reduced-motion: reduce` вимикає все одним правилом у `@layer base`,
  тож у компонентах `motion-reduce:` потрібен лише там, де стан без анімації
  має виглядати інакше (лінія прогресу).
- **e2e-роути** `src/routes/e2e-titled.tsx`, `e2e-missing.tsx`, `e2e-scene.tsx` і `e2e-ring.tsx` —
  опори для тестів shell, станів, списків і 3D-сцен; не видаляти.

## Сторінки

Конвенції кожної сторінки — у `.claude/rules/`. Файл підвантажується сам, коли
відкрито щось із його `paths` (Read, Edit, Write або `cat` одного файлу; `cat`
кількох файлів чи `grep` — ні). **Плануєш зміну сторінки чи робиш нову за її
зразком — спершу прочитай її файл.**

| Файл | Що там |
|---|---|
| `page-lists.md` | Movies, TV Shows, People, Trending; патерн роуту з search params, `ListLayout`, `SearchParamTabs` |
| `page-home.md` | hero, `useHeroCarousel`, `PosterRing`, `CardRow`, браузерні хуки `src/lib/hooks/` |
| `page-details.md` | `/movies/$id`, `/tv-shows/$id`; патерн роуту з `params`, «Load more», `ExpandableText`, `SectionTabs`, попап організації |
| `page-similar.md` | схожі: роут із `params` і `page`, спільний кеш деталей |
| `page-season.md` | сезон і модалка епізоду в адресі, `Modal`, ARIA tabs |
| `page-person.md` | людина: фільмографія, карта кар'єри, галерея, `PhotoRing` |
| `scenes.md` | 3D-сцени: `Scene`, `SceneCanvas`, як додати сцену, рух від `delta`, `tmdbTextureUrl`, e2e з підміною рендера |
| `page-search.md` | `/search` і попап пошуку: каркас з `<Outlet />`, `useSearchTerm`, `activeQuery`, `useSearchPreview` |

Нова сторінка — новий файл у `.claude/rules/` з `paths` і рядок у цій таблиці,
а не розділ тут.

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
