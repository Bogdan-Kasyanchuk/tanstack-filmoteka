## 1. Фундамент: канвас, фікстури, залежність, повідомлення, тема

- [x] 1.1 🤖 Перед стартом перечитати дошки `Detail`, `MobileDetail`, `TVShow`, `MobileTV`, `VideoModal`, `MobileVideoModal` і журнал: після `1797342557-1c59` канвас міг змінитися (зокрема, користувач міг поправити модалку відео). Якщо версія нова — записати її в design.md (Context) і звірити розбіжності. Перевірка — у design.md актуальна версія канвасу, розбіжності виправлені в артефактах або їх немає.
- [x] 1.2 🤖 Фікстури (D15): у `scripts/record-tmdb-fixtures.ts` — `trending-movie-day` і `trending-tv-day` (en, uk, `page: 1`), `tv-1396-reviews` (en, `page: 1`). Перезаписати (`node --env-file=.env scripts/record-tmdb-fixtures.ts`; без ключа — попросити користувача), дописати схеми в `src/tmdb/schemas/fixtures.test.ts`. Перевірка — `yarn vitest run src/tmdb tests/fixtures` зелений; `lookup` знаходить три нові записи.
- [x] 1.3 🤖 `yarn add @floating-ui/dom` (D7). Перевірка — пакет у `dependencies`; `yarn typecheck` зелений.
- [x] 1.4 🤖 Повідомлення в обидва `messages/*.json` (D14):
  - секції: `section_overview`, `section_networks`, `section_production_companies`;
  - дії: `action_watch_trailer`, `action_similar_movies`, `action_similar_tv`, `action_all_trending_movies_today`, `action_all_trending_tv_today`, `action_watch_on_youtube`;
  - плитки: `label_user_score`, `label_runtime`, `label_seasons_count`, `label_episodes_count` (плюрали — лише слово, uk — `one/few/many/other`), `label_video_source`, `label_created_by` («Created by» / «Творці»);
  - факти без двокрапки `fact_*` (release, first / last air date, type, original language, budget, revenue, spoken languages, countries, website);
  - a11y: `a11y_sections`, `a11y_about` (`{name}`), `a11y_previous_video`, `a11y_next_video`, `a11y_close`, `a11y_play_video` (`{name}`);
  - `status_load_more_error`.

  Перевірка — `yarn vitest run src/lib/messages.test.ts` зелений; `yarn i18n:compile` без помилок.
- [x] 1.5 🤖 `src/styles/app.css` (D5, D6, D9, D13):
  - `--animate-tilt` + `@keyframes tilt` (`rotateY(-16deg) rotateX(6deg)` → `rotateY(12deg) rotateX(-3deg)`, 7 s, alternate);
  - `@utility card-row-4`, `card-row-8` поруч із `card-row-5/6`;
  - `@utility hero-shade` (три шари затемнення бекдропа), `poster-glint` (теплий відблиск);
  - `html:has(dialog[open]) { overflow: hidden }` у `@layer base`.

  Перевірка — `yarn build` без помилок CSS; `grep card-row-8 dist/client/assets/*.css` знаходить утиліту.
- [x] 1.6 🤖 Іконки в `src/components/icons/` (inline SVG, `aria-hidden`, `currentColor`): IMDb, Wikidata, Facebook, Instagram, X, TikTok, YouTube, Close (×), Info («i» — або текстом у кнопці, як на дошці). Експорт з `index.ts`, рядки в `icons.test.tsx`. Перевірка — `yarn vitest run src/components/icons` зелений.
- [x] 1.7 🤖 `<noscript>`-стиль у `<head>` кореня (`__root.tsx`, D8): `[data-expandable]` без обрізання. Тест у `tests/e2e/document.spec.ts`: HTML `/` має в `<head>` `<noscript>` зі стилем для `[data-expandable]`; поведінку (без JS опис повний) перевіряє 9.1. Перевірка — `yarn test:e2e document` зелений.

## 2. Чисті хелпери сторінки

- [x] 2.1 🤖 Червоні тести й реалізація `src/lib/routeParams.ts` (D1, D11): `parseId('550') → 550`; `'abc'`, `'0'`, `'-5'`, `'1.5'`, `'0550'`, `'1e3'` → кидає `notFound()` (`isNotFound(error)`); `parseSeason('0') → 0`, `'01'` → `notFound()`. Перевірка — `yarn vitest run src/lib/routeParams.test.ts` зелений.
- [x] 2.2 🤖 `src/components/details/orderSeasons.ts` і `orderDepartments.ts` з тестами (D10, D11): Specials (0) останнім на фікстурі 1396; Directing, Writing, Production першими, решта — у порядку даних; відділів немає — порожній масив. Перевірка — `yarn vitest run src/components/details` зелений.
- [x] 2.3 🤖 `src/components/details/detailsFacts.ts` з тестом (не `facts.ts`: на macOS ім'я збіглося б з `Facts.tsx`) (spec «Overview and facts»): рядки фактів для movie / tv з view model + `locale` → `{ label, value | link }[]`; невідоме значення не потрапляє; мови й країни через « • »; гроші — `formatMoney`; тип шоу — `showTypeLabel`. Тест на 550 і 1396 обома мовами + «невідомий тип і мова». Перевірка — тест зелений.
- [x] 2.4 🤖 `src/components/details/sections.ts` з тестом (D5, spec «Details section tabs»): `detailsSections(details, reviewsTotal: number | null)` → упорядковані `{ id, label, count }` для Seasons (TV), Cast, Crew (різні люди), Videos, Networks (TV, `networks`, кількість мереж), Production companies (`companies`, кількість компаній), Recommendations (без лічильника), Reviews (лічильник `reviewsTotal`; `null` — пункту немає, D2); порожня секція випадає. Тест: 550 → Cast 1-й, Seasons немає; 1396 → Seasons першим, лічильник 6, Networks перед Production companies з лічильником 1; Crew рахує людину в двох відділах один раз; 550 → Production companies перед Recommendations, лічильник 5; `reviewsTotal` 14 → Reviews останній з лічильником 14, `null` → Reviews немає. Перевірка — тест зелений.
- [x] 2.5 🤖 `src/lib/imageSizes.ts` — `HERO_POSTER_SIZES`, `CAST_ROW_SIZES`, `VIDEO_ROW_SIZES`, `SEASON_POSTER_SIZES` (D9–D11) і рядки в `tmdbImage.test.ts`, що звіряють брейкпоінти. Перевірка — `yarn vitest run src/lib/tmdbImage.test.ts` зелений.

## 3. Роут фільму (навчальний блок)

- [x] 3.1 🤖 Червоні тести для 👤 3.2 (spec «Details addresses», «Details document»; D1):
  - `src/routes/movies/$id.test.ts` (node): `Route.options.params.parse({ id: '550' })` → `{ id: 550 }`; `'abc'`, `'0'`, `'0550'` → кидає `notFound()`; `Route.options.head({ loaderData: <деталі 550 з loadMediaDetails на MSW> })` → `<title>`-мета «Fight Club», опис містить «Fight Club», `links` має preload постера з `imageSrcSet` і `fetchPriority: 'high'`;
  - e2e-скелет у `tests/e2e/details.spec.ts`: `/movies/550` → h1 «Fight Club», `<title>` «Fight Club | Filmoteka»; `/uk/movies/550` → `<title>` «Бійцівський клуб | Фільмотека» (мову `head` бере з контексту запиту, тож uk — лише в e2e); `/movies/abc` і `/movies/999999999` → статус 404 і сторінка «не знайдено».

  Перевірка — `yarn vitest run src/routes/movies` червоний на заглушці (немає `params.parse` / `head`), а не через синтаксис тесту.
- [x] 3.2 👤 Дописати роут `src/routes/movies/$id.tsx` поверх заглушки: `params.parse`, `loader` з `ensureQueryData` деталей (лише деталі — тренди й відгуки додасть 👤 8.2), `head` з `loaderData`, компонент `useSuspenseQuery(details)` → поки що мінімальний `MediaDetailsPage` (з 5.9) або h1 з назвою, якщо 5.9 ще не готовий.

  Підказки:
  1. **Напрям.** Роут робить три речі: перетворює рядок з адреси на число (або каже «не знайдено»), завантажує деталі до рендеру і з тих самих даних будує `<title>`. Опції запиту — з фабрики `detailsQueries('movie', id)` (D1). Її треба кликати в момент виклику, бо мова — з `getLocale()`. Порівняй з `src/routes/movies/index.tsx`: там `validateSearch` + `onError`. Тут `params.parse` — і `onError` не потрібен (D1, чому — `router-core/router.js`, `isNotFound(err)`).
  2. **API.**
     - `params: { parse, stringify }` — Router → Guide → «Path Params» → «Parsing and stringifying path params». Хелпер `parseId` уже є (2.1).
     - `loader: ({ context, params }) => …` — `context.queryClient.ensureQueryData(opts)` повертає дані, і їх можна повернути з `loader`.
     - `head: ({ loaderData }) => ({ meta: seo({ … }), links: [ tmdbPreloadLink({ … }) ] })` — Router → «Document Head Management». Опис — `m.page_movie_description({ title })`.
     - Компонент: `Route.useParams()` → ті самі опції → `useSuspenseQuery`.
  3. **Майже код.**

     ```tsx
     export const Route = createFileRoute('/movies/$id')({
         params: {
             parse: raw => ({ id: parseId(raw.id) }),
             stringify: params => ({ id: String(params.id) })
         },
         loader: ({ context, params }) =>
             context.queryClient.ensureQueryData(detailsQueries('movie', params.id).details),
         head: ({ loaderData }) => {
             if (!loaderData) {
                 return {};
             }

             return {
                 meta: seo({ title: loaderData.title, description: m.page_movie_description({ title: loaderData.title }) }),
                 links: loaderData.posterPath
                     ? [ tmdbPreloadLink({ kind: 'poster', path: loaderData.posterPath, sizes: HERO_POSTER_SIZES }) ]
                     : []
             };
         },
         component: RouteComponent
     });
     ```

     Подумай: чому `loaderData` може бути `undefined` у `head`? Що буде з `<title>`, якщо `loader` кинув `notFound()`? Навіщо `stringify`, якщо `<Link params={ { id: 550 } }>` і так працює?

  Перевірка — тести 3.1 зелені; `yarn typecheck` зелений (`<Link to="/movies/$id" params={ { id } }>` у картках приймає число); `scan_arrows` без зауважень.
- [x] 3.3 🤖 Рев'ю 👤 3.2:
  - 404 і на SSR, і при клієнтському переході;
  - `getLocale()` лише в момент виклику;
  - `head` без `loaderData` не падає;
  - preload тих самих `sizes`, що й у постера hero;
  - конвенції.

  Зауваження — списком у чаті, правки робить користувач. Перевірка — користувач підтвердив, що зауважень не лишилося.

## 4. UI kit

- [x] 4.1 🤖 `src/components/ui/ExpandableText.tsx` + RTL-тест (spec ui-kit «Expandable text», D8): пропси `lines`, `mdLines`; `data-expandable`; кнопка після гідратації лише для обрізаного тексту (стаб `ResizeObserver` і `scrollHeight` / `clientHeight`); `aria-expanded`, «Read more» ↔ «Read less», фокус лишається на кнопці. Перевірка — `yarn vitest run src/components/ui/ExpandableText.test.tsx` зелений.
- [x] 4.2 🤖 `src/components/ui/SectionTabs.tsx` + RTL-тест (spec ui-kit «Section tabs», D5): `<nav aria-label="Sections">`, якорі `<a href="#id">` + після гідратації `navigate({ hash, resetScroll: false, hashScrollIntoView })` (не `<Link>` — D5), лічильник сірим, поточний пункт за подіями стаба `IntersectionObserver` (`aria-current`), `md:sticky md:top-15`, mobile — `overflow-x-auto edge-fade`. Перевірка — тест зелений; `scan_classnames` без зауважень.
- [x] 4.3 🤖 `src/components/ui/PersonRow.tsx` + тест (spec ui-kit «Person rows», D10): посилання на `/people/$id`, аватар 44 (`TmdbImage kind="profile"` або `Initials`), ім'я, необов'язковий підпис; доступне ім'я — ім'я + підпис. Перевірка — `yarn vitest run src/components/ui/PersonRow.test.tsx` зелений.
- [x] 4.4 🤖 `CardRow` — варіанти `cast` (8, gap 16, `card-row-8`) і `videos` (4, gap 24, `card-row-4`, mobile `basis-67.5`) (spec ui-kit «Card row» MODIFIED, D13). Тести в `CardRow.test.tsx`: клас ширини запису для кожного варіанта. Перевірка — `yarn vitest run src/components/ui/CardRow.test.tsx` зелений.
- [x] 4.5 🤖 `src/components/ui/Modal.tsx` + стаб `tests/unit/dialog.ts` (`showModal` / `close` для jsdom) + RTL-тест (spec ui-kit «Video previews and player», D6): нативний `<dialog>`, `open` проп → `showModal()` / `close()`, подія `close` → `onClose`, клік по самому `dialog` закриває, слот керування зліва в шапці, «Close»; desktop 800 по центру, `max-md:` — нижня панель з ручкою; `aria-labelledby` на заголовок. Перевірка — тест зелений; `scan_classnames`, `scan_arrows` без зауважень.
- [x] 4.6 🤖 `src/components/ui/VideoPreview.tsx` + тест: посилання на `youtube.com/watch?v=<key>` (нова вкладка), кадр `i.ytimg.com` з `srcset` mq / hq, `loading="lazy"`, play 60, назва до 2 рядків, мета «Type · YouTube · дата». Після гідратації з пропом `onOpen` клік — `preventDefault` + `onOpen()`. Перевірка — тест зелений.

## 5. Сторінка деталей

- [x] 5.1 🤖 `src/components/details/detailsQueries.ts` (D1), поки з `details` і `trending`; `reviews` додасть 6.4. Перевірка — `yarn typecheck` зелений.
- [x] 5.2 🤖 Hero: `DetailsHero.tsx`, `HeroPoster.tsx` (CSS-нахил `animate-tilt`, задня пластина, `poster-glint`, `priority`), `ScoreRing.tsx`, `StatTile.tsx`, `SocialLinks.tsx`, `HeroCreators.tsx` (TV, `PersonRow` без посади; від `xl` — скляна панель праворуч, до `xl` — над кнопками; D9) (spec «Details hero», «Details statistics»; D9; дошки — Context design.md; Відхилення 2). Бекдроп `alt=""`, `fetchPriority="low"`; крихти `Breadcrumbs`; кнопки «Watch trailer» (`<a href="#videos">` + `onClick` з пропу) і «Similar» (лише з `hasSimilar`). Перевірка — `yarn typecheck` зелений; `scan_classnames`, `scan_cn_order`, `scan_values` без зауважень.
- [x] 5.3 🤖 `Overview.tsx` (`ExpandableText` 5 / 9, max 680) і `Facts.tsx` з `detailsFacts.ts` (панель, сітка 2 колонки, WebSite на всю ширину). Перевірка — `yarn typecheck` зелений.
- [x] 5.4 🤖 `Seasons.tsx` + `SeasonCard.tsx` (spec «Seasons», D11): сітка 4 / стовпчик, рядки «Air date:», «Episodes:», «Rating:», посилання на `/tv-shows/$id/season/$season`. Перевірка — `yarn typecheck` зелений (роут-заглушка з 5.8).
- [x] 5.5 🤖 `Cast.tsx` (`CardRow variant="cast"` + `PersonTile`) і `Crew.tsx` (відділи `orderDepartments` + `departmentLabel`, `PersonRow` з посадами через кому, сітка `minmax(260px)` / стовпчик) (spec «Cast and crew»). Перевірка — `yarn typecheck` зелений.
- [x] 5.6 🤖 `Videos.tsx` (`CardRow variant="videos"` + `VideoPreview`) і `VideoDialog.tsx` на `Modal` (D6): стан `openIndex` приходить пропом; ← N / M →, неактивні на краях; iframe `youtube-nocookie.com/embed/<key>?autoplay=1&rel=0` з `title`, лише коли відкрито; бейджі типу (`videoTypeLabel`) і дати; «Watch on YouTube». RTL-тест: відкриття з індексу 1 → «2 / 3», Next → «3 / 3» і Next неактивна, `close` → iframe зник. Перевірка — тест зелений.
- [x] 5.7 🤖 `Organizations.tsx`, `OrganizationCard.tsx`, `OrganizationPopover.tsx` (spec «Networks and production companies», D7): лого 50 на світлому або ініціали, країна, «i» після гідратації з `popoverTarget` і `aria-label` «About …»; `toggle` → `opened` → `useQuery(organizationQueryOptions, enabled)`; `computePosition` + `autoUpdate` + `arrow`; стани Loading / помилка з «Try again» / «No data»; опис — `ExpandableText` 4. RTL-тест на MSW (`company-508`): до `toggle` запиту немає; після — дані Regency Enterprises; MSW 500 → повідомлення і повтор. Перевірка — тест зелений.
- [x] 5.8 🤖 Заглушки роутів (D11): `src/routes/movies/$id_.similar.tsx`, `src/routes/tv-shows/$id_.similar.tsx`, `src/routes/tv-shows/$id_.season.$season.tsx` — `params.parse` з `parseId` / `parseSeason`, `PageHeading` з крихтами (розділ → `#id` → Similar / сезон). Коментар, що їх наповнять зміни 8 і 9. Перевірка — `yarn typecheck` зелений; `/movies/550/similar` відкривається, `/movies/550/similar` і `/movies/550` — різні сторінки (`<Outlet />` у деталях не потрібен).
- [x] 5.9 🤖 `TrendingToday.tsx` (D12: `useSuspenseQuery(trending)`, `CardRow variant="media"`, `ButtonLink variant="line"` на `/trending` з `search={ { type: media } }`) і `MediaDetailsPage.tsx` (D13): порядок частин зі spec «Details page content», `SectionTabs` з `detailsSections`, стан модалки відео, секції з `id` і `scroll-mt-*`. Recommendations і Reviews поки місця під 6.x (без них сторінка компілюється). Перевірка — `yarn typecheck` зелений; `/movies/550` у `yarn dev` показує hero, Overview, таби, Cast, Crew, Videos, компанії й тренди.
- [x] 5.10 🤖 RTL-тест `src/components/details/MediaDetailsPage.test.tsx` на фікстурах 550 і 1396 (`renderAtUrl`, MSW): порядок h2 для movie і tv (spec «Movie sections in order», «TV sections in order»); h1, бейджі, слоган; плитки «8.4» / «33,595 votes» / «2h 19m»; uk-плюрали «5 сезонів», «62 епізоди»; факти 550; Specials останнім; перший відділ Crew — Directing; три посилання соцмереж з іменами; без відео — немає Videos, табу й «Watch trailer». Перевірка — `yarn vitest run src/components/details` зелений.
- [x] 5.11 🤖 Роут `src/routes/tv-shows/$id.tsx` за зразком 👤 3.2: `params.parse`, `loader` (деталі, як у movie-роуті; тренди й відгуки додає 👤 8.2 в обидва роути), `head` з `m.page_tv_show_description`, компонент. Тест `src/routes/tv-shows/$id.test.ts` — як 3.1 для 1396. Перевірка — тест зелений; `/uk/tv-shows/1396` у `yarn dev` показує «Пуститися берега».

## 6. «Load more» без втрати секції (навчальний блок)

- [x] 6.1 🤖 Червоні тести для 👤 6.2 (spec «Recommendations with load more», D3; баг 4.1):
  - `src/tmdb/media.test.ts`: ключ `['tmdb', 'recommendations-infinite', input]`; `getNextPageParam` → `2` для сторінки 1 з 17, `undefined` для 17 з 17; `initialData.pages[0]` — передана перша сторінка;
  - `src/components/details/Recommendations.test.tsx` (RTL, MSW на `movie-550-recommendations-p2`): 20 карток → «Load more» → 40, перші 20 на місці; під час запиту кнопка `aria-busy`; MSW 500 на другу сторінку → 20 карток лишаються, видно `status_load_more_error` і «Try again», повтор (MSW знову 200) → 40; остання сторінка (`totalPages: 1`) → кнопки немає; дубль `key` між сторінками — одна картка.

  Перевірка — тести червоні через відсутні `recommendationsInfiniteQueryOptions` / `Recommendations`.
- [x] 6.2 👤 Написати `recommendationsInfiniteQueryOptions` у `src/tmdb/media.ts` і компонент `src/components/details/Recommendations.tsx`: сітка карток, «Load more», помилка дотягування не ховає показане.

  Підказки:
  1. **Напрям.** Це не «список сторінок», а один запис кешу, що росте сторінками. Першу сторінку вже принесли деталі — її не треба запитувати, треба покласти як стартові дані. Помилка наступної сторінки — інший стан, ніж «запит упав»: дані є, бракує лише продовження. Покажи помилку під сіткою, а сітку не чіпай.
  2. **API.**
     - `infiniteQueryOptions` — TanStack Query → «Infinite Queries»: `initialPageParam`, `getNextPageParam` (повертає `undefined`, коли сторінок більше немає).
     - `initialData: { pages, pageParams }` і `initialDataUpdatedAt` — Query → «Initial Query Data» (чому без `initialDataUpdatedAt` свіжість рахується від монтування).
     - `useInfiniteQuery` → `data.pages`, `fetchNextPage`, `hasNextPage`, `isFetchingNextPage`, `isFetchNextPageError` (не `isError`!) — Query → API → `useInfiniteQuery`.
     - Склеювання й дедуп — `select` або `useMemo` над `data.pages.flatMap(page => page.results)`.
     - Кнопка — `Button variant="line" loading`, сітка — `CardGrid` + `MediaCard`.
  3. **Майже код.**

     ```ts
     export const recommendationsInfiniteQueryOptions = (input: MediaDetailsInput, first: { page: Page<MediaCard>, updatedAt: number }) =>
         infiniteQueryOptions({
             queryKey: [ 'tmdb', 'recommendations-infinite', input ],
             queryFn: ({ pageParam, signal }) => getRecommendations({ data: { ...input, page: pageParam }, signal }),
             initialPageParam: 1,
             getNextPageParam: last => (last.page < last.totalPages ? last.page + 1 : undefined),
             initialData: { pages: [ first.page ], pageParams: [ 1 ] },
             initialDataUpdatedAt: first.updatedAt,
             staleTime: FRESHNESS.details.staleTime
         });
     ```

     ```tsx
     const query = useInfiniteQuery(recommendationsInfiniteQueryOptions(input, first));
     const cards = /* усі сторінки, без дублів за key */;
     // сітка завжди з cards; під нею — або помилка + «Try again» (isFetchNextPageError),
     // або «Load more» (hasNextPage && hydrated), loading = isFetchingNextPage
     ```

     Подумай: звідки взяти `updatedAt` деталей (`queryClient.getQueryState(details.queryKey)`)? Що зробить «Try again» — `refetch()` чи `fetchNextPage()`, і чому `refetch()` тут гірший?

  Перевірка — тести 6.1 зелені; `yarn typecheck` зелений; `scan_arrows` без зауважень.
- [x] 6.3 🤖 Рев'ю 👤 6.2:
  - першої сторінки не запитується повторно (MSW не бачить запиту p1);
  - помилка не ховає сітку;
  - «Load more» немає до гідратації;
  - ключі карток;
  - конвенції.

  Зауваження — списком у чаті, правки робить користувач. Перевірка — користувач підтвердив, що зауважень не лишилося.
- [x] 6.4 🤖 Reviews за патерном 👤 6.2 (spec «Reviews», D4): `reviewsInfiniteQueryOptions({ media, id })` у `media.ts` (без мови, без `initialData`) + тест ключа й `getNextPageParam`; `visibleReviews.ts` (не `reviews.ts`: на macOS він конфліктує з `Reviews.tsx`) з `visibleReviews(data)` (відгуки з непорожнім текстом) + тест; `Reviews.tsx` (`useInfiniteQuery` тих самих опцій — кеш спільний зі сторінкою, D2; немає даних → `null`; `visible` по 6 з `visibleReviews`, помилка дотягування як у 6.2), `ReviewCard.tsx` (аватар — `TmdbImage kind="profile"` для шляху TMDB, `<img>` для абсолютної URL, інакше перша літера; оцінка ★ без нуля; `ExpandableText` 6; бейджі Created / Updated — `formatDate`), Поки `loader` відгуків не запитує (👤 8.2), сторінка показує їх, щойно запит у браузері завершиться. RTL-тест на `movie-550-reviews`: 6 → 12 → 14 і кнопки немає; відгук без оцінки без бейджа; порожній текст не рендериться. Перевірка — `yarn vitest run src/components/details/Reviews.test.tsx` зелений.

## 7. Підключення Recommendations і Reviews

- [x] 7.1 🤖 `MediaDetailsPage` — Recommendations (з 👤 6.2) і Reviews (6.4) на своїх місцях. Reviews поки без умови й без пункту табу (`detailsSections(details, null)`) — їх додасть 👤 8.2. Перевірка — `yarn vitest run src/components/details` зелений; у `yarn dev` на `/movies/550` «Load more» рекомендацій і відгуків працює.

## 8. Паралельний `loader`: відгуки не ламають сторінку (навчальний блок)

- [x] 8.1 🤖 Червоні тести для 👤 8.2 (spec «Details render on the server», «Reviews failure», «Details section tabs»; D2):
  - `src/routes/movies/$id.test.ts` (node): `loader` з `QueryClient`, у якого `ensureQueryData` і `prefetchInfiniteQuery` підмінено (`vi.spyOn`) на проміси, що тест резолвить вручну. До першого резолву викликано всі три: деталі, тренди (`ensureQueryData`) і відгуки (`prefetchInfiniteQuery` з `detailsQueries('movie', 550).reviews`). Послідовні `await` тест не пройдуть. `loader` повертає деталі;
  - `src/components/details/MediaDetailsPage.test.tsx` (RTL, MSW): відгуки `movie-550-reviews` уже в кеші → у першому рендері пункт «Reviews 14» останнім і шість відгуків; MSW 500 на відгуки (`retry: false`) → h1 на місці, ні секції Reviews, ні пункту; лише відгуки з порожнім текстом → ні секції, ні пункту;
  - e2e у `details.spec.ts`: HTML `/movies/550` (`request.get`, без браузера) містить заголовок «Reviews» і текст першого відгуку; помилка відгуків — мок-сервер (`tests/e2e/tmdb-mock/server.ts`, 🤖 додає) віддає для окремого id деталі з фікстури 550, а на його відгуки — 500, тож паралельним тестам це не заважає → статус 200, сторінка без Reviews і пункту; CDN-заголовок документа ≤ 3600.

  Перевірка — тести червоні: `loader` поки запитує лише деталі, а сторінка показує Reviews без умови й без пункту табу.
- [x] 8.2 👤 Паралельний `loader` і `hasReviews`: деталі, тренди й відгуки — в одному `Promise.all`, відгуки — через `prefetchInfiniteQuery`; у `MediaDetailsPage` — одна умова для секції Reviews і її пункту в табах. Те саме — у TV-роуті.

  Підказки:
  1. **Напрям.** Без деталей сторінки немає, без трендів документ закешується на CDN не на той строк (D2), а без відгуків сторінка цілком може жити. `loader` має дочекатися всіх трьох, але одночасно, і помилка відгуків не повинна ставати помилкою сторінки. Сторінка вирішує, чи є Reviews, зі стану того самого запиту — і для секції, і для табу.
  2. **API.**
     - `Promise.all` — MDN.
     - `queryClient.ensureQueryData` проти `prefetchQuery` / `prefetchInfiniteQuery` — Query → Reference → `QueryClient`: хто з них кидає помилку, а хто ні.
     - `useInfiniteQuery` — Query → «Infinite Queries». На сервері дані вже в кеші, бо його наповнив `loader`, а `@tanstack/react-router-ssr-query` (`src/router.tsx`) передає кеш у браузер.
     - `isSuccess` / `status` — Query → «Queries» → стани запиту.
     - `visibleReviews` з 6.4, `detailsSections(details, reviewsTotal)` з 2.4.
  3. **Майже код.**

     ```ts
     loader: async ({ context, params }) => {
         const queries = detailsQueries('movie', params.id);
         const [ details ] = await Promise.all([
             context.queryClient.ensureQueryData(queries.details),
             context.queryClient.ensureQueryData(queries.trending),
             context.queryClient.prefetchInfiniteQuery(queries.reviews)
         ]);

         return details;
     }
     ```

     ```tsx
     const reviews = useInfiniteQuery(detailsQueries(props.details.media, props.details.id).reviews);
     const hasReviews = reviews.isSuccess && visibleReviews(reviews.data).length > 0;
     const sections = detailsSections(props.details, hasReviews ? reviews.data.pages[0].totalResults : null);
     ```

     Подумай: що зміниться, якщо третій рядок у `Promise.all` замінити на `ensureInfiniteQueryData`? А якщо відгуки винести з `Promise.all` в окремий `await` після нього? Чому `useInfiniteQuery` тут на сервері не показує «завантаження»?

  Перевірка — тести 8.1 зелені; `yarn typecheck` зелений; `scan_arrows` без зауважень.
- [x] 8.3 🤖 Рев'ю 👤 8.2:
  - три запити справді паралельні, `await` по черзі немає;
  - відгуки — `prefetchInfiniteQuery`, помилка не доходить до `errorComponent`;
  - секція й пункт табу — з однієї умови;
  - TV-роут так само;
  - конвенції.

  Зауваження — списком у чаті, правки робить користувач. Перевірка — користувач підтвердив, що зауважень не лишилося; `yarn test:e2e details` (відгуки в HTML, помилка відгуків, CDN) зелений.

## 9. e2e і наявні тести

- [x] 9.1 🤖 `tests/e2e/details.spec.ts` (D16) — доповнити скелет із 3.1 і 8.1:
  - en / uk на 550 і 1396: h1, порядок h2, факти, `<title>`, Specials останнім;
  - 404: `/movies/abc`, `/tv-shows/999999999` на SSR і при клієнтському переході (посилання в `/e2e-titled`);
  - desktop 1440: таби липкі після прокрутки, клік «Crew» → адреса `#crew`, заголовок видно під табами; 8 плиток Cast; 4 прев'ю відео;
  - модалка: «Watch trailer» → «1 / 3», «Next video» → «2 / 3», Esc → модалка закрита, iframe немає, фокус на «Watch trailer»; клік поза вікном закриває;
  - попап: «About Regency Enterprises» → дані, Esc → закритий, фокус на «i»;
  - «Load more»: рекомендації 20 → 40; відгуки 6 → 12 → 14;
  - «All trending movies today» → `/trending?type=movie` без запиту `/_serverFn`;
  - «Similar movies» → `/movies/550/similar`; картка сезону → `/tv-shows/1396/season/1`; картка Cast → `/people/<id>`;
  - mobile 390: модалка — нижня панель, таби гортаються, Cast — 128;
  - без JS: повний опис, 6 відгуків, прев'ю — посилання на YouTube, немає «Load more» і «i»;
  - `emulateMedia({ reducedMotion: 'reduce' })`: постер hero без анімації (`animation-name: none`).

  Перевірка — `yarn test:e2e details` зелений у chromium, webkit, mobile.
- [x] 9.2 🤖 Наявні e2e й тести, що спиралися на заглушки: `lists.spec.ts` (після переходу з картки h1 — назва, а не `#id`), можливі опори в `shell.spec.ts` (пункт меню «Movies» поточний на `/movies/550`). Перевірка — `yarn test:e2e` зелений повністю; `yarn check` зелений.

  Підсумок (2026-12-16): `details.spec.ts` — 86 з 86 (без JS — уся `ExpandableText` без обрізання; фокус у модалці й попапі — з клавіатури, бо Safari не фокусує посилання й кнопки на клік мишею). Повний набір — 439 пройшли, по одному нестабільному тесту `shell.spec.ts` на прогін (різні: «keeps the path», «scroll to top»); окремо `shell.spec.ts` × 3 — 183 з 183. Причина — та сама, що описана в `i18n.spec.ts` («language switcher»): у dev клік до гідратації перебиває `location.reload()` `lazyRouteComponent`. Ця зміна shell не чіпала.

## 10. Звірка й завершення

- [x] 10.1 🤖 Візуальна звірка на 1440 і 390: `/movies/550`, `/tv-shows/1396`, модалка відео, попап — скриншоти Playwright проти `Detail`, `MobileDetail`, `TVShow`, `MobileTV`, `VideoModal`, `MobileVideoModal`. Розбіжності — або виправити, або дописати в design.md «Відхилення від дошок» з причиною. Перевірка — список розбіжностей порожній або кожна пояснена в design.md.
- [x] 10.2 🤖 Документація й ревізія:
  - скрипти `tailwind-format` (`scan_classnames`, `scan_cn_order`, `scan_values`, `scan_arrows`) по `src`;
  - `yarn specs:check`;
  - CLAUDE.md — розділ «Сторінки деталей»: патерн роуту (`params.parse` з `parseId`, `loader`, `head(loaderData)`), `detailsQueries`, що чекає SSR і чому без стрімінгу (D2, CDN; `prefetchInfiniteQuery` для другорядного), infinite-опції з `initialData`, `Modal` / `popover` / `ExpandableText` / `SectionTabs` / `PersonRow` в ui-kit, невкладені заглушки Similar і сезону;
  - master plan — ✅ з датою для 4.1, 5.2, 5.4, частини 7 у 3.1, 3.2, 5.1, 6.1, 6.2, 9.3; O10, частини 7 в O6, O7, O9, O11, O12; у зміні 8 — заглушка `$id_.similar` уже є; у 9 — `Modal` і `PersonRow` готові, заглушка сезону є; у 14 — CSS-постер `HeroPoster` як fallback; у 👤 зміни 7 «Стрімінг другорядних блоків» замінено на «Паралельний `loader`» (рішення 2026-12-15).

  Перевірка — скрипти без зауважень; `yarn specs:check` зелений; `yarn check` зелений; `yarn test:e2e` зелений повністю.
- [x] 10.3 🤖 Деплой на preview / `develop` і `node scripts/check-deploy.ts <url>` (за потреби — перевірку сторінки деталей у скрипт). Вручну: `/uk/movies/550` і `/uk/tv-shows/1396` українською; «Watch trailer» грає з `youtube-nocookie`; попап компанії в Firefox на місці (floating-ui); у справжньому Safari (macOS, iOS) постер hero нахиляється об'ємно (Playwright WebKit `preserve-3d` не рендерить — design.md, Risks); у Network немає окремого запиту відгуків. Заміри: TTFB `/movies/550` і `/tv-shows/1396` на промаху CDN (кілька разів, `curl -w '%{time_starttransfer}'`) і для порівняння час відповіді TMDB на деталі й на відгуки окремо; цифри — у design.md (D2). Якщо відгуки помітно додають до TTFB — запропонувати користувачу стрімінг з fallback `null` (D2, альтернатива). Перевірка — скрипт зелений, спостереження збігаються, цифри записано.

  Стан (2026-12-16): PR #9 злито в `develop` → production. `check-deploy` з новими перевірками деталей — 11 з 11; uk-сторінки українською; трейлер — `youtube-nocookie`; під час завантаження жодного `/_serverFn` (відгуки в HTML); попап компанії по центру «i» (Chromium, WebKit); заміри — у design.md, D2 (стрімінг не потрібен). Користувач вручну: попап у Firefox на місці, постер hero у справжньому Safari нахиляється об'ємно.
