## 1. Фундамент: канвас, дані, фікстури, повідомлення

- [x] 1.1 🤖 Перечитати дошки `Season`, `MobileSeason`, `EpisodeModal`, `EpisodeModalCast`, `EpisodeModalMedia`, `MobileEpisodeModal`, `MobileEpisodeModalOverview`, `MobileEpisodeModalMedia` і журнал (`handoff`, `handoff2`). Якщо версія канвасу вже не `1797434274-96df` — записати нову в design.md (Context) і звірити розміри hero, картки, модалки й табів. Перевірка — у design.md актуальна версія; розбіжності виправлені в артефактах або їх немає.
- [x] 1.2 🤖 Бекдроп шоу в сезоні (D9):
  - `src/tmdb/schemas/tv.ts`: `backdrop_path` у `showWithSeasonRaw`, `show.backdropPath`;
  - тест у `tv.test.ts`: `loadSeason(seasonOne).show.backdropPath` дорівнює `backdrop_path` фікстури.

  Перевірка — `yarn vitest run src/tmdb/tv.test.ts` зелений.
- [x] 1.3 🤖 Фікстури (D13):
  - `scripts/record-tmdb-fixtures.ts`: `tv-1396-s1e2` (en, uk) з параметрами `loadEpisode`;
  - перезаписати: `node --env-file=.env scripts/record-tmdb-fixtures.ts` (без ключа — попросити користувача);
  - схема S1E2 у `src/tmdb/schemas/fixtures.test.ts` — `episode(locale)`.

  Перевірка — `yarn vitest run src/tmdb tests/fixtures` зелений; `lookup('tv/1396/season/1/episode/2')` знаходить запис.
- [x] 1.4 🤖 Повідомлення (D12): нові ключі в обидва `messages/*.json`, `number` у `label_episode_code` — рядок. Перевірка — `yarn vitest run src/lib/messages.test.ts` зелений; `yarn i18n:compile` без помилок.
- [x] 1.5 🤖 Розміри картинок (D10) у `src/lib/imageSizes.ts`:
  - `EPISODE_CARD_SIZES`, `EPISODE_DIALOG_STILL_SIZES`, `EPISODE_STILL_GRID_SIZES`;
  - рядки в `tmdbImage.test.ts`, що звіряють брейкпоінти.

  Перевірка — `yarn vitest run src/lib/tmdbImage.test.ts` зелений.
- [x] 1.6 🤖 `HistoryState` (D2): `declare module '@tanstack/react-router' { interface HistoryState { episodeFromSeason?: boolean } }` у `src/router.tsx` з коментарем, навіщо. Перевірка — `yarn typecheck` зелений.

## 2. Запити й чисті функції сезону

- [x] 2.1 🤖 `src/components/season/seasonQueries.ts` з тестом (D1):
  - `seasonQueries(id, season, episode?)` → `{ season, episode: … | null }`, мова — `getLocale()` у момент виклику;
  - `seasonLabel(seasonNumber)` — «Season N» / «Specials» (бейдж hero) і `seasonTitle(season)` — `season.name` або `seasonLabel`, якщо назви немає (крихти, h1, `head`, рядок модалки);
  - тест: ключі `['tmdb', 'season', { id, season, locale }]` і `['tmdb', 'episode', { id, season, episode, locale }]`; без `episode` — `null`; зміна мови між викликами дає інший ключ; `seasonLabel(0)` — «Specials», uk `seasonLabel(1)` — «Сезон 1»; порожня назва → `seasonLabel`.

  Перевірка — `yarn vitest run src/components/season` зелений.
- [x] 2.2 🤖 `src/components/season/episodeCrew.ts` з тестом (D7):
  - `episodeKeyCrew(crew)` — «Directed by», «Written by» (`Writer`, `Teleplay`, `Screenplay`), «Director of Photography», порожні не повертаються;
  - `episodeCrewRows(crew)` — рядок на людину з посадами з усіх відділів.

  Тест на crew S1E1 і на зрізі з людиною у двох відділах. Перевірка — `yarn vitest run src/components/season` зелений.
- [x] 2.3 🤖 `src/components/season/episodeTabList.ts` з тестом (D6; файл не `episodeTabs.ts`: на регістронечутливій ФС macOS `./EpisodeTabs` резолвився б у нього): таби `overview` / `people` / `media`, порожні не повертаються, лічильники (рядки Cast + Crew; кадри + відео). Тест на S1E1 і на зрізах: без кадрів і відео — без `media`; без опису, посад і посилань — без `overview`. Перевірка — `yarn vitest run src/components/season` зелений.

## 3. `Modal`: висока, з сервера, закриття без JS

- [x] 3.1 🤖 `src/components/ui/Modal.tsx` (D3):
  - `size: 'fit' | 'tall'`;
  - атрибут `open` до гідратації;
  - `showModal()` після неї;
  - «Close» у `<form method="dialog">`;
  - `onClose` лише на закриття користувачем.

  CSS у `app.css`: `dialog[open]:not(:modal)` — fixed, центр, над хедером, тінь замість `::backdrop`. Тести в `Modal.test.tsx`:
  - `tall` дає прокручуване тіло;
  - SSR-рендер (`renderToString`) з `open` має атрибут `open`;
  - сабміт форми «Close» → `onClose`;
  - `open` → `false` пропом → `onClose` не викликано.

  Перевірка — `yarn vitest run src/components/ui src/components/details` зелений (зокрема `VideoDialog.test.tsx`); `scan_arrows` без зауважень.
- [x] 3.2 🤖 `NO_SCRIPT_CSS` у `src/routes/__root.tsx` (D5): `[data-tabs] [role=tablist]{display:none}` і `@layer base{[data-tabs] [role=tabpanel][hidden]{display:block!important}}` (шар і `!important` — проти preflight, D5). Перевірка — `yarn typecheck` зелений; поведінку без JS перевіряє e2e 8.4.

- [x] 3.3 🤖 `src/components/ui/YouTubePlayer.tsx` (D8): iframe з `VideoDialog` без змін (`youtube-nocookie`, `autoplay=1&rel=0`, `allow`, `title`; фокус — проп `autoFocus` із внутрішнім ref: `ref` у `props` без деструктуризації ламає правило `react-hooks/refs`); `VideoDialog` переходить на нього. Перевірка — `yarn vitest run src/components/details/VideoDialog.test.tsx` зелений без змін тесту; RTL на `YouTubePlayer`: `src` з `youtube-nocookie.com/embed/<key>`, `title` — назва.

## 4. Роут сезону (навчальний блок)

- [x] 4.1 🤖 Червоні тести для 👤 4.2 — `src/routes/tv-shows/$id_.season.$season.test.ts` (node), за зразком `movies/$id_.similar.test.ts`; опції читати через вузький тип (D1, D11, D14; spec «Season addresses», «Season page not found», «Season document»):
  - **`validateSearch`:**
    - `{}` → `{}`;
    - `{ episode: 2 }` → `{ episode: 2 }`;
    - `'abc'`, `0`, `1.5` → кидає;
    - `onError` з `SearchParamError` → `notFound()`;
  - **`loaderDeps`:** `{ search: { episode: 3 } }` → `{ episode: 3 }`;
  - **`loader`** з підставним `ensureQueryData` (дані — `loadSeason` / `loadEpisode` на MSW, `vi.mock('@/tmdb/cache.server')`):
    - без `episode` просить лише `season`;
    - з `episode` — `season` і `episode` разом, поки жоден проміс не відпущено;
    - повертає `{ season, episode }`;
    - епізод 99 → `notFound()`;
  - **`head`:**
    - сезон 1 en → «Breaking Bad: Season 1 | Filmoteka»;
    - з епізодом 1 → «Pilot — Breaking Bad: Season 1 | Filmoteka»;
    - опис `page_season_description`;
    - preload постера з `HERO_POSTER_SIZES`;
    - без `loaderData` — `{}` і не кидає;
  - **e2e-скелет у `tests/e2e/season.spec.ts`:**
    - `/tv-shows/1396/season/1` → h1 «Breaking Bad: Season 1»;
    - `?episode=1` → діалог «Pilot» відкритий;
    - `?episode=abc`, `?episode=99`, `/season/99` → 404.

  Перевірка — `yarn vitest run src/routes/tv-shows` червоний саме на заглушці (немає `validateSearch` / `loader` / `head`), а не через синтаксис тесту.
- [x] 4.2 👤 Дописати роут `src/routes/tv-shows/$id_.season.$season.tsx` поверх заглушки:
  - `validateSearch` з необов'язковим `episode` + `onError`;
  - `loaderDeps`;
  - паралельний `loader` (сезон + епізод, якщо є);
  - `head` із заголовком епізоду й preload постера;
  - компонент: `Route.useParams()` + `Route.useLoaderDeps()` → `<SeasonPage id season episode />`. До 6.6 — тимчасово h1 і список назв епізодів, щоб пройшли e2e-скелет і тести.

  Підказки:
  1. **Напрям.** Search тут не фільтр списку, а стан модалки: поле необов'язкове, без значення за замовчуванням. `loader` такий самий паралельний, як на Similar. Різниця одна: другого запиту може не бути, якщо `episode` в адресі немає. 404 на невідомий епізод дає сам запит епізоду, перевіряти за списком сезону не треба (D1).
  2. **API.**
     - `z.object({ episode: z.int().positive().optional() })`; роутер розбирає `?episode=2` як JSON, тож приходить число, а `abc` — рядок.
     - `onError: notFoundOnInvalidSearch` — як на списках.
     - `loaderDeps: ({ search }) => ({ episode: search.episode })` — Router → Guide → [Data Loading → loaderDeps](https://tanstack.com/router/latest/docs/framework/react/guide/data-loading#using-loaderdeps-to-access-search-params).
     - Опції запитів — `seasonQueries(params.id, params.season, deps.episode)` (2.1).
     - `head: ({ loaderData, params }) => …` — назва сезону — `seasonTitle(season)` (2.1), `seo()`, `tmdbPreloadLink`.
  3. **Майже код.**

     ```tsx
     loader: async ({ context, params, deps }) => {
         const queries = seasonQueries(params.id, params.season, deps.episode);
         const [ season, episode ] = await Promise.all([
             context.queryClient.ensureQueryData(queries.season),
             queries.episode ? context.queryClient.ensureQueryData(queries.episode) : null
         ]);

         return { season, episode };
     },
     ```

     Подумай:
     - Чому без `loaderDeps` крок «Next» у модалці не завантажив би новий епізод?
     - Що станеться із запитом сезону, коли змінився лише `episode`?
     - Чому `.optional()`, а не `.default(…)` + `stripSearchParams`, як на списках?

  Перевірка — тести 4.1 (Vitest) зелені; `yarn typecheck` зелений; `scan_arrows` без зауважень.
- [x] 4.3 🤖 Рев'ю 👤 4.2:
  - 404 і на SSR, і при клієнтському переході;
  - `getLocale()` лише в момент виклику (через фабрику);
  - `loaderDeps` рівно `{ episode }`;
  - `head` без `loaderData` не кидає;
  - формат за `tailwind-format`.

  Зауваження — у чат; правки робить користувач. Перевірка — після правок `yarn vitest run src/routes/tv-shows` зелений.

## 5. Навігація модалки в історії (навчальний блок)

- [x] 5.1 🤖 Червоні тести для 👤 5.2 — `src/components/season/useEpisodeNavigation.test.tsx` (jsdom, `renderAtUrl` з пам'яттю історії), D2; spec «Episode modal address», «Episode modal navigation»:
  - `episode` — з search адреси, `undefined` без нього;
  - `<Link { ...openOptions(1) }>` на `/tv-shows/1396/season/1` веде на `?episode=1` і кладе `state.episodeFromSeason`;
  - після переходу за `openOptions(1)` і `close()` — адреса без `episode`, у історії на запис менше (`router.history.length` / `back()` не відкриває модалку);
  - після двох `stepOptions` і `close()` — те саме: кроки не додали записів;
  - на адресі `?episode=2` без `state` `close()` замінює адресу на `/tv-shows/1396/season/1` (довжина історії та сама);
  - жодна з навігацій не скидає прокрутку (`resetScroll: false` в опціях);
  - **e2e-скелет у `season.spec.ts`:** «Back після відкриття карткою закриває модалку», «Esc і Back не відкривають її знову», «два Next і Back закривають модалку», «Close на прямій адресі прибирає `episode`».

  Перевірка — `yarn vitest run src/components/season/useEpisodeNavigation` червоний на відсутньому хуку.
- [x] 5.2 👤 Написати хук `src/components/season/useEpisodeNavigation.ts`: `{ episode, openOptions(n), stepOptions(n), close() }`.

  Підказки:
  1. **Напрям.** Адреса каже, чи модалка відкрита. Запис історії каже, звідки вона відкрилася. Відкриття — push з позначкою в `state`, крок — replace з тією ж позначкою. Закриття — `back()`, якщо позначка є (попередній запис — ця ж сторінка без модалки), інакше replace на адресу без `episode`. Жодна з навігацій не прокручує сторінку (D2).
  2. **API.**
     - `useSearch({ strict: false })` — `episode` з будь-якої сторінки.
     - Опції `<Link>`: `to: '.'`, `search: prev => ({ ...prev, episode: n })`, `replace`, `resetScroll: false`, `state` — Router → Guide → [Navigation](https://tanstack.com/router/latest/docs/framework/react/guide/navigation). `state` приймає й функцію `prev => …`, щоб перенести позначку.
     - Поточний `state` — `useRouterState({ select: s => s.location.state })` або `useLocation()`.
     - `useRouter().history.back()` і `useNavigate()` з `replace: true` для закриття.
     - Тип позначки вже є — `HistoryState` (1.6).
  3. **Майже код.**

     ```ts
     const close = () => {
         if (location.state.episodeFromSeason) {
             router.history.back();

             return;
         }

         void navigate({ to: '.', search: ({ episode: _, ...rest }) => rest, replace: true, resetScroll: false });
     };
     ```

     Подумай:
     - Чому прапорець у `state` історії, а не в `useState`? Що буде після оновлення сторінки на `?episode=4`?
     - Чому крок — replace? Скільки разів довелося б тиснути Back після п'яти кроків?
     - Чому не `useCanGoBack()`?

  Перевірка — тести 5.1 (Vitest) зелені; `yarn typecheck` зелений; `scan_arrows` без зауважень.
- [x] 5.3 🤖 Рев'ю 👤 5.2:
  - `state` переноситься при кроці;
  - `resetScroll: false` скрізь;
  - `close()` не кличе дві навігації;
  - хук не знає про роут, крім search і `state`.

  Зауваження — у чат. Перевірка — після правок тести 5.1 зелені.

## 6. Вигляд

- [x] 6.1 🤖 `src/components/season/EpisodeCard.tsx` + RTL (D10; spec «Episodes grid»):
  - `<Link { ...openOptions(n) }>`;
  - кадр `still` з `alt=""`, без кадру — `NoImage`;
  - затемнення; бейджі номера, ★ і тривалості; «дата · тип», назва;
  - поточна — `data-current`, рамка й бейдж акцентом;
  - hover за журналом;
  - mobile 16/10, від `md` — 20/12.

  Тест (`renderAtUrl` на `/tv-shows/1396/season/1`):
  - доступне ім'я починається з «Pilot»;
  - `href` — `/tv-shows/1396/season/1?episode=1`;
  - без тривалості, рейтингу, дати — жодного порожнього бейджа і «0»;
  - тип «Finale» для сьомого епізоду.

  Перевірка — `yarn vitest run src/components/season` зелений; `scan_classnames` / `scan_cn_order` без зауважень.
- [x] 6.2 🤖 `src/components/season/EpisodeGrid.tsx`:
  - `SectionTitle` «Episodes»;
  - `<ol>` 2 → `md:3` → `lg:4`, gap 12/8 → 24;
  - `priority` перших 4 карток.

  Перевірка — RTL: 7 `listitem`, перші 4 картинки з `fetchpriority="high"`.
- [x] 6.3 🤖 `src/components/season/SeasonHero.tsx` + RTL (D10; spec «Season hero»):
  - бекдроп шоу;
  - крихти «TV Shows / шоу / сезон»;
  - `HeroPoster`;
  - бейджі («Season 1» / «Specials», ★, дата, «7 episodes»);
  - h1;
  - `ExpandableText` (5 / 9): опис під hero на mobile, у колонці від `md`.

  Тест: крихти й посилання на `/uk/tv-shows/1396`, h1, бейджі без `null`, сезон 0 → «Specials», без опису — без абзацу. Перевірка — `yarn vitest run src/components/season` зелений.
- [x] 6.4 🤖 `EpisodeTabs` і панелі (`EpisodeOverview`, `EpisodePeople`, `EpisodeMedia`) у `src/components/season/` + RTL (D6, D7, D8; spec «Episode modal content»):
  - ARIA tabs з `data-tabs`, клавіші ←/→/Home/End;
  - Overview: опис, `dl` ключових посад, `SocialLinks`;
  - Cast & crew: `PersonRow`, «Guest»;
  - Media: кадри (`EPISODE_STILL_GRID_SIZES`, без дії); відео — `VideoPreview` з `onOpen`, активоване — `YouTubePlayer` на його місці (D8), одне за раз; `EpisodeMedia` лише в активній панелі, `key` — номер епізоду.

  Тест: стрілка вправо з Overview обирає «Cast & crew»; неактивні панелі `hidden`; гості після постійного касту з «Guest»; зріз без кадрів і відео — без таба Media; клік по прев'ю дає iframe `youtube-nocookie` з `autoplay` на його місці й фокус на ньому; клік по другому — один iframe, з другим ключем; перемикання на Overview — iframe немає. Перевірка — `yarn vitest run src/components/season` зелений.
- [x] 6.5 🤖 `src/components/season/EpisodeDialog.tsx` + RTL (D4; spec «Episode modal navigation», «Episode modal content»):
  - `Modal size="tall"`;
  - стрілки — `IconLink` зі `stepOptions`, на краях — неактивна `IconButton`, фокус на протилежну стрілку, якщо поточна зникла;
  - лічильник позиції;
  - `aria-busy` під час `pending`;
  - верх (кадр, бейджі з голосами, «шоу · сезон», h2 → `labelledBy`);
  - таб лишається при кроці, якщо він є.

  Тест: «Pilot» — «1 / 7», «Previous episode» неактивна, ім'я діалогу «Pilot», бейдж «588 votes»; останній епізод — «Next episode» неактивна. Перевірка — `yarn vitest run src/components/season` зелений.
- [x] 6.6 🤖 `src/components/season/SeasonPage.tsx` і підключення в роуті (D10):
  - `useSuspenseQuery` сезону;
  - `SeasonHero` → `EpisodeGrid` (поточна картка з `episode`) → `EpisodeDialog`, лише якщо `episode` є;
  - тимчасова розмітка з 4.2 прибирається.

  Перевірка — RTL на фікстурах: h1, 7 карток, із `episode` — діалог; `yarn vitest run src/components/season src/routes/tv-shows` зелений.

## 7. Опори для e2e

- [x] 7.1 🤖 `src/routes/e2e-titled.tsx`: посилання «Missing season» (`/tv-shows/1396/season/99`) і «Invalid episode» (`/tv-shows/1396/season/1?episode=99`) для клієнтських 404. Перевірка — `yarn typecheck` зелений; на них спирається e2e 8.3.

## 8. e2e

- [x] 8.1 🤖 `tests/e2e/season.spec.ts` — вміст (spec «Season hero», «Episodes grid», «Episode modal content»):
  - `/tv-shows/1396/season/1` desktop: крихти, бейджі, h1, 7 карток у 4 колонки, перша — «Pilot», остання — «Finale»;
  - mobile 390: опис під hero з «Read more», 2 колонки, таб-бар підсвічує TV Shows; модалка — панель знизу;
  - `/uk/tv-shows/1396/season/1?episode=1`: тексти українською, «Пілотна серія», таби;
  - таби: «Cast & crew» з гостями «Guest», «Media» з кадрами й відео;
  - відео: до кліку на сторінці немає iframe й запитів до `youtube-nocookie.com`; клік по прев'ю — iframe на його місці, нової вкладки немає (`context.pages()` — одна); «Next episode» — iframe зник.

  Перевірка — `yarn test:e2e season` зелений (без запущеного `yarn dev`).
- [x] 8.2 🤖 Адреса й історія (spec «Episode modal address», «Episode modal navigation»):
  - картка → `?episode=1` без прокрутки сторінки (`scrollY` до й після);
  - «Next» → «2 / 7», адреса `?episode=2`, h2 другого епізоду;
  - чотири сценарії історії з 5.1;
  - фокус після Esc — на картці «Pilot»;
  - сторінка під модалкою не прокручується.

  Перевірка — `yarn test:e2e season` зелений.
- [x] 8.3 🤖 Документ, кеш і 404 (spec «Season document», «Season page not found»):
  - `<title>` сезону, епізоду (en, uk) і зміна при Next / Close;
  - `Netlify-CDN-Cache-Control` з `s-maxage=86400` на `?episode=1`;
  - 404 SSR: `/tv-shows/abc/season/1`, `/season/01`, `/season/99`, `?episode=abc`, `?episode=0`, `?episode=99`;
  - клієнтські 404 з `/e2e-titled` (7.1).

  Перевірка — `yarn test:e2e season` зелений.
- [x] 8.4 🤖 Без JS (spec «Season renders on the server and without JavaScript»):
  - картка → `?episode=1`, модалка видима;
  - опис, Cast, Crew, Stills видно підряд, табів немає;
  - «Next episode» → `?episode=2`;
  - «Close» ховає модалку.

  Перевірка — `yarn test:e2e season` зелений.

## 9. Завершення

- [x] 9.1 🤖 Заміряти розмір HTML `/tv-shows/1396/season/1` і `?episode=1` (`curl -s … | wc -c`, gzip — `| gzip | wc -c`) і записати в design.md (Risks). Перевірка — числа в design.md.
- [x] 9.2 🤖 Документація:
  - `CLAUDE.md` — розділ «Сторінка сезону»: роут, `episode` у search, `useEpisodeNavigation` і `HistoryState`, `Modal` (`tall`, SSR, форма), ARIA-таби й `NO_SCRIPT_CSS`; префікс `tab_` у переліку ключів;
  - `migration-master-plan.md` — зміна 9 ✅ з датою, 5.1, 6.1, O1, O4, O12 (частина 9).

  Перевірка — `git diff` двох файлів.
- [x] 9.3 🤖 Ревізія формату: `node .claude/skills/tailwind-format/scripts/scan_classnames.mjs src` і `scan_cn_order`, `scan_values`, `scan_arrows`. Перевірка — сканери без зауважень по нових файлах.
- [x] 9.4 🤖 `yarn check` і `yarn specs:check`. Перевірка — обидві команди зелені.
- [x] 9.5 🤖 `scripts/check-deploy.ts` — нові перевірки:
  - `/tv-shows/1396/season/1` — статус 200, `<title>` «Breaking Bad: Season 1 | Filmoteka»;
  - `?episode=1` — «Pilot — Breaking Bad: Season 1 | Filmoteka»;
  - `/uk/tv-shows/1396/season/1` — «Пуститися берега: Сезон 1 | Фільмотека»;
  - повторний запит — CDN-hit не довше доби.

  Перевірка — `node scripts/check-deploy.ts http://localhost:3000` після `yarn build && yarn preview`: нові рядки у виводі (CDN локально може бути пропущено).
- [ ] 9.6 👤 (обліковий запис) Preview-деплой PR на Netlify; `node scripts/check-deploy.ts <url>`, а також відкладена перевірка продакшну зі зміни 8. Перевірка — усі перевірки зелені, зокрема нові з 9.5.
