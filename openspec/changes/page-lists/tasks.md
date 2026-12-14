## 1. Фундамент: переліки, повідомлення, фікстури

- [x] 1.1 🤖 Перед стартом перечитати журнал і дошки з proposal: канвас міг змінитися після `1797240528-36ba`. Якщо версія нова — записати її в design.md (Context) і звірити розбіжності. Перевірка — у design.md актуальна версія канвасу; розбіжності або виправлені в артефактах, або їх немає.
- [x] 1.2 🤖 `src/tmdb/lists.ts` (D2): винести `MOVIE_LIST_TYPES`, `TV_LIST_TYPES`, `TRENDING_TYPES`, `TRENDING_TIMES` експортованими `as const`-масивами; `mediaListInput` і `trendingInput` беруть їх. Так схема search роуту не розійдеться з входом server fn. Перевірка — `yarn vitest run src/tmdb/lists.test.ts` зелений без змін тестів; `yarn typecheck` зелений.
- [x] 1.3 🤖 Повідомлення в обидва `messages/*.json` (D5, D8, відхилення 3):
  - `page_trending_title` — Trending / У тренді;
  - `filter_today`, `filter_this_week`;
  - `label_page` з `{page}` — page {page} / сторінка {page};
  - `a11y_movie_lists`, `a11y_tv_lists`, `a11y_period`, `a11y_media_type`.

  Перевірка — `yarn vitest run src/lib/messages.test.ts` зелений; `yarn i18n:compile` без помилок.
- [x] 1.4 🤖 Фікстури (D9): у `scripts/record-tmdb-fixtures.ts` записи `movie-now-playing` (`movie/now_playing`), `trending-all-week`, `trending-person-day`, обидві мови, `page: 1`. Записати `node --env-file=.env scripts/record-tmdb-fixtures.ts` і дописати їх у `src/tmdb/schemas/fixtures.test.ts`. Якщо перезапис змінив інші фікстури й через це впали тести — розібратися з дрейфом TMDB, а не відкочувати мовчки. Перевірка — `git status tests/fixtures` показує 6 нових файлів і оновлений `index.json`; `yarn vitest run src/tmdb` зелений.

## 2. Чисті функції й конфіг розділів

- [x] 2.1 🤖 Червоний тест `src/lib/listTitle.test.ts` (D5, spec list-pages «List document title and description»):
  - `listTitle('Movies', [ 'Now playing' ], 1)` → «Movies: Now playing»;
  - `listTitle('Movies', [ 'Top rated' ], 2)` → «Movies: Top rated, page 2»;
  - `listTitle('People', [], 3)` → «People, page 3»;
  - `listTitle('Trending', [ 'This week', 'People' ], 1)` → «Trending: This week, People»;
  - uk: «Фільми: З найвищим рейтингом, сторінка 2».

  Перевірка — тест червоний через відсутній модуль.
- [x] 2.2 🤖 `src/lib/listTitle.ts`; номер сторінки — `m.label_page({ page })`, мова — у момент виклику. Перевірка — тести 2.1 зелені.
- [x] 2.3 🤖 `src/components/lists/mediaLists.ts` — `MEDIA_LISTS` для `movie` і `tv` (D6): переліки з 1.2, тип за замовчуванням, h1, доступне ім'я групи; на кожен тип — підпис фільтра й підзаголовок (функції `m.*`, не рядки). Тест `mediaLists.test.ts`:
  - кожен тип з переліку даних має підпис і підзаголовок;
  - тип за замовчуванням — у переліку;
  - підзаголовки en збігаються з таблицею spec «List page content».

  Перевірка — `yarn vitest run src/components/lists` зелений.

## 3. Фільтри `SearchParamTabs`

- [x] 3.1 🤖 Червоні RTL-тести `src/components/ui/SearchParamTabs.test.tsx` (spec ui-kit «Filter tabs», D7), через `renderAtUrl`:
  - на `/movies?type=popular&page=3` пункт «Top rated» веде на `/movies?type=top_rated`: `page` прибрано, інші params на місці;
  - на `/trending?time=week&page=2` пункт типу `person` веде на `/trending?time=week&type=person`;
  - на `/uk/movies` посилання з префіксом `/uk`;
  - `aria-current="page"` рівно в одного пункту — того, чий `value` збігається з пропом, навіть коли параметра в адресі немає;
  - група — `role="group"` з доступним ім'ям з пропа `label`.

  Сценарій «значення за замовчуванням без параметра» тут не перевіряється: його дає `stripSearchParams` справжнього роуту (D2), тож він в e2e 5.1. Перевірка — тест червоний через відсутній модуль.
- [x] 3.2 🤖 `src/components/ui/SearchParamTabs.tsx` за D7 і дошками:
  - база — mobile-чип, `md:` — сегмент у «пігулці» `panel`;
  - обгортка групи на mobile — рядок з прокруткою, маскою країв і `-mx-5 px-5`;
  - неактивний пункт — `text-text/75` (відхилення 2), поточний — білий фон, текст `bg`;
  - фокус — біла обводка 2 з відступом 2; hover за журналом;
  - класи — за скілом `tailwind-format`.

  Перевірка:
  - тести 3.1 зелені;
  - `node .claude/skills/tailwind-format/scripts/scan_classnames.mjs src` і `scan_values.mjs src` без зауважень;
  - `yarn check` зелений.

## 4. Каркас сторінки списку

- [x] 4.1 🤖 `FIRST_ROW = 5` переїжджає з `src/routes/index.tsx` у `src/components/cards/grid.ts`; головна бере його звідти. Перевірка — `yarn typecheck` зелений; `yarn test:e2e data` зелений.
- [x] 4.2 🤖 `src/components/lists/ListLayout.tsx` (D6): контейнер `CONTAINER`, `PageHeading` (крихти «Home / <розділ>»), слот фільтрів, сітка з відступом 20, `Pagination`. Відступи — за дошкою: фільтри → 20 → сітка → 32 / 20 → пагінація. Перевірка — `yarn typecheck` зелений; `scan_classnames` без зауважень.
- [x] 4.3 🤖 `src/components/lists/MediaListPage.tsx` — `ListLayout` + `SearchParamTabs` (`param="type"`) + `CardGrid` з `MediaCard`, `priority` для першого ряду, `CARD_GRID_SIZES`. Пропси: `media`, `type`, `page`, `data`. RTL-тест на фікстурі `movie-popular.en.json`, рендер через `renderAtUrl`: h1 «Movies», підзаголовок «Popular movies», поточний фільтр «Popular», 20 карток, пагінація. Перевірка — тест зелений.

## 5. Роут Movies (навчальний блок)

- [x] 5.1 🤖 Червоні тести для 👤 5.2.
  - `src/routes/movies/index.test.ts` — опції роуту як чисті функції (`Route.options`):
    - `validateSearch`: `{}` → `{ type: 'now_playing', page: 1 }`; `{ type: 'popular', page: 2 }` проходить; `{ type: 550 }`, `{ page: 'abc' }`, `{ page: 0 }`, `{ page: 501 }`, `{ page: 1.5 }` кидають;
    - невідомий ключ (`{ foo: 1 }`) викидається;
    - `onError(new SearchParamError(...))` кидає `notFound` (`isNotFound`); `onError(new Error('x'))` не кидає;
    - `loaderDeps({ search: { type: 'popular', page: 2 } })` → `{ type: 'popular', page: 2 }`;
    - `loader` з підробленим `context.queryClient.ensureQueryData` отримує опції з ключем `['tmdb', 'media-list', { media: 'movie', type: 'popular', page: 2, locale: 'en' }]`;
    - `head({ match: { search: { type: 'top_rated', page: 2 } } })` → `title` «Movies: Top rated, page 2 | Filmoteka», опис «Movies with a top rating».
  - `tests/e2e/lists.spec.ts`, частина Movies (spec list-pages, ui-kit «Filter tabs»):
    - `/movies` — h1 «Movies», підзаголовок «Movies that are currently in theatres», поточний «Now playing», перші назви з фікстури `movie-now-playing`, `<title>` «Movies: Now playing | Filmoteka»;
    - на `/uk/movies?type=popular` фільтр «Зараз у прокаті» веде на `/uk/movies`;
    - клік «Popular» → `/movies?type=popular`, `<title>` оновився, Back → `/movies` з «Now playing»;
    - `/movies?type=550`, `/movies?type=550/similar`, `/movies?page=abc`, `/movies?page=501` — статус 404 і сторінка «не знайдено»;
    - клієнтський перехід на `/movies?type=550` (посилання на `/e2e-titled` або `page.evaluate` з `router.navigate`) — «не знайдено», а не помилка;
    - CDN-заголовок `/movies?type=popular` — 3600;
    - Back на вже бачений список — без нового запиту `_serverFn`.

  Перевірка — `yarn vitest run src/routes/movies` і `yarn test:e2e lists` червоні на відсутній поведінці роуту, а не на синтаксисі.
- [x] 5.2 👤 Дописати роут `src/routes/movies/index.tsx` поверх заглушки: `validateSearch` + `search.middlewares` + `onError` + `loaderDeps` + `loader` + `head`; компонент рендерить `MediaListPage` (4.3) з даними з `useSuspenseQuery`.

  Підказки:
  1. **Напрям.** Роут — «дріт» між адресою й даними. Адреса → валідований search (тип і сторінка, завжди визначені) → deps (що з search потрібно `loader`) → `loader` кладе дані в кеш Query → компонент читає той самий запис → `head` називає документ. Невалідна адреса має дійти до 404, а не до сторінки помилки. Значення за замовчуванням живуть у схемі, але в адреси посилань не потрапляють. Зразок `loader` + `useSuspenseQuery` — `src/routes/index.tsx` (і чому там фабрика, а не константа).
  2. **API.**
     - `validateSearch` приймає zod-схему напряму. Router → Guide → «Search Params» → «Validating Search Params» (zod). Перелік типів — `MOVIE_LIST_TYPES` (1.2), сторінка — `page` з `@/tmdb/input`, `.default(…)`.
     - `search: { middlewares: [ stripSearchParams({ … }) ] }` — той самий розділ, «Search middlewares».
     - `onError` роуту і `SearchParamError` з `@tanstack/react-router`; `notFound()` — Router → Guide → «Not Found Errors». Увага: `notFound()` усередині `validateSearch` **не** дасть 404 — роутер загорне його в `SearchParamError` (design.md, Context, D3).
     - `loaderDeps` / `deps` у `loader` — Router → Guide → «Data Loading» → «Using Search Params in Loaders».
     - `head: ({ match }) => …` — Router → Guide → «Document Head Management»; заголовок — `listTitle` (2.2), тексти — `MEDIA_LISTS.movie` (2.3), мета — `seo()`.
     - У компоненті — `Route.useLoaderDeps()`.
  3. **Майже код.**

     ```tsx
     const moviesSearch = z.object({
         type: z.enum(MOVIE_LIST_TYPES).default('now_playing'),
         page: page.default(1)
     });

     const movies = (deps: { type: MovieListType, page: number }) =>
         mediaListQueryOptions({ media: 'movie', ...deps, locale: getLocale() });

     export const Route = createFileRoute('/movies/')({
         validateSearch: moviesSearch,
         search: { middlewares: [ stripSearchParams({ type: 'now_playing', page: 1 }) ] },
         onError: error => {
             if (error instanceof SearchParamError) {
                 throw notFound();
             }
         },
         loaderDeps: ({ search }) => ({ type: search.type, page: search.page }),
         loader: ({ context, deps }) => context.queryClient.ensureQueryData(movies(deps)),
         head: ({ match }) => ({ meta: seo({ title: …, description: … }) }),
         component: RouteComponent
     });
     ```

     У компоненті: `const deps = Route.useLoaderDeps(); const { data } = useSuspenseQuery(movies(deps));` → `<MediaListPage media="movie" { ...deps } data={ data } />`. Якщо `onError` тестом 5.1 не викликається з `SearchParamError`, перевір, що в `validateSearch` саме схема, а не функція з `try/catch`.

  Перевірка — тести 5.1 (Vitest і e2e Movies) зелені в chromium, webkit, mobile; `scan_arrows` без зауважень (стрілки `onError`, `loader`); `yarn check` зелений.
- [x] 5.3 🤖 Рев'ю 👤 5.2:
  - сценарії spec;
  - `getLocale()` лише в момент виклику;
  - deps рівно ті, що читає `loader`;
  - `onError` пропускає інші помилки;
  - формат за скілом `tailwind-format` і конвенціями (`props.x`, імпорти);
  - консоль e2e без розбіжностей гідратації на `/uk/movies?type=popular&page=3`.

  Зауваження — списком у чаті, правки робить користувач. Перевірка — користувач підтвердив, що зауважень не лишилося.

## 6. TV Shows, People, Trending (за патерном 5.2)

- [x] 6.1 🤖 Винести обробник `onError` з 5.2 у `src/lib/listSearch.ts` (`notFoundOnInvalidSearch`) з тестом: `SearchParamError` → `notFound`, інша помилка — без змін. Роут Movies бере його — правка у файлі користувача лише після його згоди на рев'ю 5.3. Перевірка — `yarn vitest run src/lib/listSearch.test.ts src/routes/movies` зелений.
- [x] 6.2 🤖 Червоні e2e `tests/e2e/lists.spec.ts`, решта сторінок:
  - `/uk/tv-shows` — h1 «Телешоу», підзаголовок «Телешоу в ефірі сьогодні», поточний «В ефірі сьогодні»;
  - `/tv-shows` без JS: клік «Popular» → `/tv-shows?type=popular` з назвами з `tv-popular`;
  - `/people` — картки людей «Person · …», фільтрів немає, `<title>` «People | Filmoteka»; `/people?page=abc` → 404; `/people?type=popular` = `/people`;
  - `/trending` — дві групи («Period», «Type»), поточні «Today» і «All», назви з `trending-all-day`, жоден пункт меню чи таб-бару без `aria-current`;
  - `/trending?type=person` — картки людей з `trending-person-day`, `<title>` «Trending: Today, People | Filmoteka»;
  - `/trending?time=week` — назви з `trending-all-week`, підзаголовок «Trending this week…», поточний «This week». Комбінації `week` + `person` у фікстурах немає (мок зіставляє шлях), її заголовок перевіряє 2.1;
  - на `/trending?time=week&page=2` тип «People» веде на `/trending?time=week&type=person`;
  - `/uk/trending?time=month` → 404 українською;
  - mobile 390: кожна група фільтрів — один рядок (`scrollWidth > clientWidth`, висота рядка = висоті чипа).

  Перевірка — `yarn test:e2e lists` червоний на відсутніх сторінках, частина Movies зелена.
- [x] 6.3 🤖 Роут `/tv-shows/` за патерном 5.2 з `MEDIA_LISTS.tv` і `notFoundOnInvalidSearch`. Перевірка — e2e TV з 6.2 зелені.
- [x] 6.4 🤖 Роут `/people/`: `page` зі `stripSearchParams({ page: 1 })`, `peopleListQueryOptions`, `ListLayout` без фільтрів, `CardGrid` з `PersonCard`, `head` — `listTitle(m.nav_people(), [], page)` і `page_people_description`. Перевірка — e2e People з 6.2 зелені.
- [x] 6.5 🤖 RTL-тест сітки трендів на зміненій фікстурі (D9): копія `trending-all-day.en.json`, де фільм і серіал мають однаковий `id`, плюс одна людина → три картки, посилання `/movies/<id>`, `/tv-shows/<id>`, `/people/<id>`, без попередження React про ключі. Перевірка — тест червоний через відсутній компонент сторінки.
- [x] 6.6 🤖 Роут `src/routes/trending.tsx` (D1, D8): схема `time` / `type` / `page` з переліків 1.2, `stripSearchParams({ time: 'day', type: 'all', page: 1 })`, дві `SearchParamTabs`, `MultiCard`, підзаголовок за `time`, `head` — `listTitle(m.page_trending_title(), [ період, тип ], page)`. Перевірка — 6.5 і e2e Trending з 6.2 зелені; `yarn check` зелений.

## 7. Звірка й завершення

- [x] 7.1 🤖 Візуальна звірка з дошками на 1440 і 390: `/movies`, `/tv-shows`, `/people`, `/trending` — скриншоти Playwright проти `Movies`, `MobileMovies`, `TVShows`, `MobileTVShows`, `People`, `MobilePeople`, `Trending`, `MobileTrending`. Розбіжності — або виправити, або дописати в design.md «Відхилення від дошок» з причиною. Перевірка — список розбіжностей порожній або кожна пояснена в design.md.
- [x] 7.2 🤖 Документація й ревізія:
  - скрипти `tailwind-format` (`scan_classnames`, `scan_cn_order`, `scan_values`, `scan_arrows`) по `src`;
  - CLAUDE.md — розділ «Сторінки списків»: патерн роуту (`validateSearch` + `stripSearchParams` + `onError` → 404, `loaderDeps`, `loader`, `head`), `SearchParamTabs`, `ListLayout`, `MEDIA_LISTS`;
  - master plan — ✅ з датою для 1.1, 1.2 (частина 5), 1.5, 3.1, O7, O9; O9 і план змін: `/trending/$time` → `/trending?time` (D1);
  - коментарі-заглушки в роутах прибрані.

  Перевірка — скрипти без зауважень; `yarn check` зелений; `yarn test:e2e` зелений повністю.
- [ ] 7.3 🤖 Деплой на preview / `develop` і `node scripts/check-deploy.ts <url>`; вручну — `/uk/movies?type=top_rated&page=2` з даними й заголовком українською, `/movies?type=550` віддає 404, `/trending?time=week` працює. Перевірка — скрипт зелений, спостереження збігаються.
