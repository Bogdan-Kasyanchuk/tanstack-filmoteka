## Context

Мотивація — `proposal.md`. Вимоги — `specs/media-details-page/spec.md`, `specs/ui-kit/spec.md`.

**Стан після `page-home`:**
- `src/routes/movies/$id.tsx`, `src/routes/tv-shows/$id.tsx` — заглушки: крихти з `#id`, без `loader`, `params.parse` і `head`. Коментар у них прямо віддає ці три речі 👤-задачі цієї зміни.
- Шар даних (`src/tmdb/media.ts`) готовий:
  - `mediaDetailsQueryOptions({ media, id, locale })` → `MovieDetails | TvDetails`. Одним запитом приходять деталі, `cast` (злитий), `crew` (за відділами, за кількістю людей), `videos` (лише YouTube, Trailer → Teaser → Clip), `socialLinks` (готові URL), `recommendations` (перша сторінка), `hasSimilar`, `productionCompanies`. Для TV ще `creators`, `networks`, `seasons`, `showType`, лічильники. Невідоме — `null`, англійський фолбек опису вже в даних;
  - `recommendationsQueryOptions` / `reviewsQueryOptions` — посторінкові, ключ на сторінку. Відгуки без мови;
  - `organizationQueryOptions({ kind, id, locale })` — попап;
  - `trendingQueryOptions({ type, time, page, locale })` — `type` уже приймає `movie` і `tv`.
- Фікстури: `movie-550` і `tv-1396` обома мовами, `movie-550-recommendations-p2`, `movie-550-reviews` (14 відгуків, 1 сторінка, два без оцінки), `company-508`, `network-174`. **Немає** `trending/movie/day`, `trending/tv/day` і відгуків `tv/1396`.
- UI kit: `CardRow` (варіанти `media` 5 і `people` 6), `CardGrid`, `MediaCard`, `PersonTile`, `Initials`, `Button` (`loading`), `ButtonLink`, `IconButton`, `Badge`, `Skeleton`, `Breadcrumbs`, `TmdbImage` (`priority`), `tmdbPreloadLink`. Утиліти `edge-fade`, `poster-lit`. Хуки `useReducedMotion`, `useInView`, `useDocumentVisible`, `useFitLines`.
- Хедер `sticky top-0 h-15` (60 px). Роутер 1.171: `params.parse` пропускає `notFound()` як є (`router-core/router.js`: `isNotFound(err) → paramsError = err`), а `validateSearch` загортає помилки в `SearchParamError`.
- `cacheFor(клас)` звужує `Netlify-CDN-Cache-Control` документа під час SSR. Працює, лише поки заголовки не відправлено.
- Модалок і попапів у проекті ще немає. `@floating-ui/dom` не встановлено.

**Канвас «Filmoteka Redesign» `1797344113-df9b`** (перезвірено 2026-12-16 на старті apply; планувалося на `1797342557-1c59` від 2026-12-15). Нових записів журналу після «ВІДЕО (15.12)» немає; на дошках `Detail`, `MobileDetail`, `TVShow`, `MobileTV`, `VideoModal`, `MobileVideoModal` порядок h2, таби, висоти дошок (5473 / 6399 / 6045 / 7352), keyframes `tilt`, відблиск і затемнення hero — як описано нижче, розбіжностей з артефактами немає. Дрібниці модалки для верстки: на mobile шапка без лінії знизу, тіло `0 20 20`, бейджі h20/12, «Watch on YouTube» 12. Звірено з дошками `Detail`, `MobileDetail`, `TVShow`, `MobileTV`, `Projector`, `R3F` («Depth poster») і з журналом (`handoff`, `handoff2`). На початку зміни додано дошки `VideoModal` / `MobileVideoModal` і запис журналу «ВІДЕО (15.12)» (рішення користувача: модалка для відео, каркас — модалка епізоду). Далі на дошках `Detail`, `MobileDetail`, `TVShow`, `MobileTV` Production companies переставлено спершу перед Reviews, потім — на місце Recommendations, одразу після Videos, і додано таб «Production companies» з лічильником (якір `#companies`). Порядок блоків — як на дошках (рішення користувача 2026-12-15): hero (TV: з Creators) → Overview і факти → таби → [TV: Seasons] → Cast → Crew → Videos → [TV: Networks] → Production companies → Recommendations → Reviews → Trending today. Networks на TV — над Production companies і в табах (з лічильником, якір `#networks`). Creators на TV — у hero (дошки `TVShow` 6045 і `MobileTV` 7352 заввишки). Старіший запис журналу «таби одразу після Overview» (рев'ю 8.12) для TV не діє. Попередня версія канвасу (`page-home`) — `1797240528-36ba`.

Що звідти береться:
- **Hero desktop:** бекдроп `object-position: center 30%` із трьома шарами: градієнт зліва `.92 → .85 @45% → .55`, теплий radial лампи `rgba(245,179,1,.12)` на 18%/30%, низ `bg → 0 @45%`. Контейнер 1280, падінги `92 20 20` (мінус хедер 60 — див. «Відхилення»). Крихти окремим рядком (→ 32 / 20). Постер 350×525, р12, `perspective 1000`, `tilt 7s ease-in-out infinite alternate` (`rotateY(-16°) rotateX(6°)` → `rotateY(12°) rotateX(-3°)`), задня пластина `translateZ(-14px)`, відблиск `linear-gradient(115deg, …rgba(255,226,160,.28)…)`. Постер → інфо 40, колонка gap 20. Бейджі h24/14 → [h1 Fira 88/.92 капсом · слоган 16 italic `#b4b4c0`] gap 12 → плитки → жанри h24/14 → соцмережі 40 (без фону, іконки .72 → 1) → кнопки (primary «Watch trailer», ghost «Similar»).
- **Hero mobile:** бекдроп h300, далі `margin-top: -188` ряд [постер 136×204 + (бейджі h20/12 → 20 → h1 36/.95 · слоган 14)], gap 20, низ тексту = низ постера. Під hero: плитки (2 колонки), жанри h20/12, соцмережі, кнопки по половині ширини, Overview, факти — через 20.
- **Плитки:** h60, pad 0/12, р12, мін. 90, фон `.06`, рамка `.08`; число 20/700 → підпис 12/600 `#9a9aa8`. Кільце User score 44 з оцінкою 14/700 всередині, праворуч «User score» 16 / «547 votes». Mobile — `mstat`, кільце 46/12.
- **Overview + факти:** ряд gap 100. Overview max 680, h2 48 → 12 → текст 16/1.6 `#c8c8d2`. Факти — панель р16, pad 24, фон `#14141b`, сітка 2 колонки, gap 20/24; dt 12/600 uppercase .06em `#8a8a98` → 8 → dd 16/700. WebSite — на всю ширину, акцентом.
- **Таби:** `nav[aria-label=Sections]`, sticky, фон `rgba(11,11,15,.88)` + blur 12, лінія `.08` знизу; пункти 16/700 h40 `#9a9aa8`, поточний — білий з лінією лампи 2, лічильник `#6b6b78`, gap 28. Mobile — у рядок з `mask-image`, gap 24. Перша секція — 20 від табів, `scroll-margin-top: 80`.
- **Seasons:** desktop сітка 4, gap 24; картка — pad 16, gap 16, постер 95 р12, фон `#14141b`, рамка `.06`; назва 24/700 → рядки «Air date: **…**», «Episodes:», «Rating:» 14 (сірий / білий 700), gap 8. Mobile — стовпчик gap 12, постер 80, pad 12.
- **Cast:** `(100% − 112) / 8`, gap 16, плитка `.pc` 2:3 р12, ім'я 16/700 · персонаж 12/500. Mobile — 128.
- **Crew:** сітка `minmax(260px, 1fr)`, gap 32/40; відділ h3 12/600 uppercase → 12 → рядки gap 12; рядок `.prow` — аватар 44 р12 (ініціали 14), ім'я 14/700 → посада 12/500. Mobile — стовпчик gap 20.
- **Videos:** 4 видно, gap 24, `.thumb` 16:9 р12, play 60 (іконка 36), hover — play лампою; назва 16/700 до 2 рядків · мета 12 «Teaser · YouTube · Oct 25, 2026». Mobile — 270.
- **Модалка відео** (нові дошки): desktop 800 по центру, mobile — нижня панель з ручкою 40×4; р16, фон `#14141b`, тінь. Шапка pad 20 з лінією: стрілки 40 круглі, лічильник 12/700 `7ch` («1» білий, «/ 4» `#6b6b78`), розпірка, × 40. Тіло pad 20, gap 20: плеєр 16:9 р12 → [бейджі тип (лампа) · дата (.08) · «Watch on YouTube» 14/700 лампою праворуч] → 12 → назва 24/700 (mob 16).
- **Recommendations:** `CardGrid` (`.grid`), «Load more» — `btn-line` по центру, 32 від сітки.
- **Reviews:** desktop 3 колонки, gap 24; mob стовпчик gap 12. Картка р16, pad 20 (desktop CSS 24 перекрито `.rev{padding:20px}`), gap 12; шапка: аватар 50 коло (буква 20), ім'я 16/700 · @username 12/500, оцінка ★ h24 праворуч угорі; текст 14/1.6 з «Read more»; футер — бейджі «Created: …» / «Updated: …» (700).
- **Організації:** desktop сітка 4, gap 16; картка — pad 12, gap 12, р12, фон `#14141b`; лого 50×50 р12 на світлому `#f4f4f6` (без лого — ініціали); назва 16/700 + «i» 24 (коло, рамка `.2`, 14), країна 12/500. Mobile — стовпчик gap 12. Попап: 320 по центру «i» (mob 350 — ширина картки), стрілка 12, кінчик ~8 від «i», pad 16, р12, фон `#1c1c25`; dl gap 12: dt 12/500 → dd 14/700, далі опис 14 з Read more. Відкритий — «i» білий.
- **Creators (TV, у hero):** desktop — скляна панель `flex: 0 0 240px` праворуч від інфо, верх — по верху бейджів, край — по контейнеру; pad 20, р16, фон `rgba(11,11,15,.6)` + `backdrop-blur 12`, рамка `.08`, gap 16; підпис «CREATED BY» як `dt` фактів (12/600 капсом, `#8a8a98`); рядки `.prow` 44 стовпчиком, gap 12. Mobile — над кнопками: підпис → 8 → рядки з переносом, gap 12/20.
- **Trending today:** `CardRow` медіа (5, gap 24), під ним `btn-line` «All trending movies today» (32 / 20).

## Goals / Non-Goals

**Goals:**
- Одна сторінка деталей і один набір компонентів для Movie і TV. Різниця — у даних (`media`) і кількох TV-блоках.
- Роут-патерн деталей (`params.parse` → `loader` → `head(loaderData)`), який повторять Season, Person, Similar.
- Підвалини для наступних змін: модалку відео в зміні 9 переиспользує модалка епізоду. `ExpandableText`, `PersonRow` і `SectionTabs` знадобляться на Person і Season. CSS-постер hero стане fallback'ом R3F-сцени в зміні 14.

**Non-Goals:**
- Сторінки Similar і сезону — лише заглушки роутів (зміни 8, 9).
- `og:image` з постера чи бекдропа: прев'ю лишається загальним `/og.png` (spec `document-shell`). Бекдроп TMDB не 1200×630, а спец-картинки потребують окремого рендера.
- Модалка відео в адресі (`?video=…`): відео — локальний стан, ділитися ним немає сенсу. Модалка епізоду (зміна 9) — інша історія.
- R3F-постер: CSS-нахил — fallback, глибина й `PresentationControls` — зміна 14.
- Відгуки мовою сторінки: TMDB майже не має неанглійських, операція свідомо en (spec `tmdb-data`).

## Decisions

### D1. Роути тонкі, сторінка одна — `MediaDetailsPage`

```ts
// src/components/details/detailsQueries.ts
export function detailsQueries(media: Media, id: number) {
    const locale = getLocale();
    return {
        details: mediaDetailsQueryOptions({ media, id, locale }),
        trending: trendingQueryOptions({ type: media, time: 'day', page: 1, locale }),
        reviews: reviewsInfiniteQueryOptions({ media, id })
    };
}
```

- Фабрика, а не константа модуля (`getLocale()` у момент виклику, i18n-routing D2). Роут і компоненти кличуть її з тим самим входом, тож ключі збігаються.
- `src/routes/movies/$id.tsx` і `src/routes/tv-shows/$id.tsx` мають лише `params`, `loader`, `head`, `component`. Компонент роуту бере `useSuspenseQuery(details)` і рендерить `<MediaDetailsPage details={ data } />`. Розгалуження за `details.media` — усередині сторінки (TV-блоки). Звуження типу — `details.media === 'tv'`.
- **`params.parse`:** рядок → `id` за регуляркою `^[1-9]\d*$`, інакше `throw notFound()`. На відміну від `validateSearch`, роутер пропускає `notFound()` з `params.parse` без обгортки, тож `onError` не потрібен. `z.coerce` не беремо: він пропустив би `0550` і `1e3` — дві адреси одного фільму.
- **`head`:** з `loaderData` — `loader` повертає деталі (`ensureQueryData`). Звідти `seo({ title, description: m.page_movie_description({ title }) })` і `links: [ tmdbPreloadLink({ kind: 'poster', path, sizes: HERO_POSTER_SIZES }) ]` (O11). `head` ізоморфний, тож при клієнтському переході бере ті самі дані з кешу.
- 👤 **роут `/movies/$id`** (params, loader, head). 🤖 кладе червоні тести (`src/routes/movies/$id.test.ts`): `params.parse` для `550`, `abc`, `0`, `0550`; `head` дає заголовок і preload. TV-роут 🤖 повторює за зразком.

**Альтернатива:** один роут `/$media/$id`. Але адреси різні (`movies` / `tv-shows`), меню підсвічує розділ за роутом, а крихти теж різні. Два файли по ~30 рядків дешевші за умовну логіку в одному.

### D2. SSR чекає деталі, тренди й першу сторінку відгуків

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

- **Стрімінгу немає** (рішення користувача 2026-12-15). Три запити йдуть паралельно, тож відповідь чекає найповільнішого з них, а не суму. Сторінка приходить цілою: без скелетонів, без стрибка Trending today, з лічильником Reviews у табах одразу.
- **Тренди чекаються через CDN.** Документ мусить кешуватися за найкоротшим класом своїх даних (spec `tmdb-data`): тренди — `list` (1 год). Заголовки відповіді відправляються, щойно починається потік HTML, тож `cacheFor('list')` має спрацювати до рендеру. Відгуки — клас `details`, як і документ.
- **Відгуки — `prefetchInfiniteQuery`, а не `ensureInfiniteQueryData`.** `prefetch*` ніколи не кидає: помилка лишається станом запиту в кеші, і сторінка рендериться без Reviews (spec «Reviews failure»). `ensure*` кинув би, і другорядний блок дав би сторінку помилки.
- **Читання — `useInfiniteQuery` без Suspense.** `MediaDetailsPage` бере `useInfiniteQuery(queries.reviews)`: на сервері й при переході дані вже в кеші, тож перший рендер — з відгуками. Умова `hasReviews` = запит успішний і є хоча б один відгук з текстом (`visibleReviews`, D4). Вона ж керує і секцією, і пунктом табу (`detailsSections(details, reviewsTotal)`, D5). Межа помилок і `<Suspense>` не потрібні. `Reviews` бере ті самі опції — кеш спільний.
- **Після помилки на сервері** запит з помилкою може не потрапити в дегідратований кеш, і тоді браузер після гідратації запитає відгуки знову (Risks). Гідратація не розходиться: і сервер, і браузер спершу рендерять сторінку без Reviews.
- Клієнтський перехід: `loader` чекає ті самі три запити, а поки — `defaultPendingComponent`, як на інших сторінках.
- 👤 **паралельний `loader`, відгуки не ламають сторінку:** `Promise.all` з трьох запитів, `prefetchInfiniteQuery` для відгуків, `hasReviews` у `MediaDetailsPage`. 🤖 кладе червоні тести: усі три запити стартують до завершення першого; MSW 500 на відгуки → сторінка без Reviews і пункту; e2e — відгуки вже в HTML.

**Альтернатива — стрімінг відгуків** (`void prefetchInfiniteQuery` у `loader`, `useSuspenseInfiniteQuery` у `<Suspense>` + межа помилок). Перший байт раніше, але Reviews стоять над Trending today: скелетон невідомої висоти дає стрибок трендів, коли відгуки приходять. У більшості тайтлів TMDB відгуків немає, тож скелетон показувався б даремно й зникав разом з усією висотою. Пункт Reviews у табах з'являвся б пізніше за інші. Якщо заміри після деплою (10.3) покажуть, що відгуки помітно гальмують відповідь, — повернути стрімінг з fallback `null`: секція з'являється лише тоді, коли відгуки є.

**Заміри після деплою (10.3, 2026-12-16, production `tanstack-filmoteka.netlify.app`, з Києва).** Час сервера — від надісланого запиту до першого байта (`time_starttransfer − time_pretransfer`), по 6 запитів:

| | промах CDN (`?ttfb=<випадкове>`, `fwd=vary-miss`) | влучання CDN |
|---|---|---|
| `/movies/550` | 360–620 ms | 160–370 ms |
| `/tv-shows/1396` | 250–540 ms | 160–230 ms |

TMDB напряму (5 запитів; перший — без кешу TMDB, далі з ним): деталі з `append_to_response` 130–160 → 20–45 ms, відгуки 240–255 → 20–95 ms, тренди 130 → 20–45 ms. Відгуки не повільніші за деталі, а три запити `loader` ідуть паралельно, тож відповідь чекає найдовшого, а не суми; функція з TMDB додає до влучання ~100–300 ms. **Стрімінг не потрібен** — лишаємо паралельний `loader`. TTL документа деталей у `Cache-Status` ≈ 3600 (клас `list` від трендів), як і очікувалось.

### D3. «Load more» рекомендацій — `infiniteQueryOptions` з першою сторінкою з деталей

```ts
// src/tmdb/media.ts
export const recommendationsInfiniteQueryOptions = (input: MediaDetailsInput, first: { page: Page<MediaCard>, updatedAt: number }) =>
    infiniteQueryOptions({
        queryKey: [ 'tmdb', 'recommendations-infinite', input ],
        queryFn: ({ pageParam, signal }) => getRecommendations({ data: { ...input, page: pageParam }, signal }),
        initialPageParam: 1,
        getNextPageParam: last => last.page < last.totalPages ? last.page + 1 : undefined,
        initialData: { pages: [ first.page ], pageParams: [ 1 ] },
        initialDataUpdatedAt: first.updatedAt,
        staleTime: FRESHNESS.details.staleTime
    });
```

- Перша сторінка вже прийшла з деталями (O3), тож вона — `initialData`. На сервері запиту немає, на клієнті перша сторінка не запитується повторно. `initialDataUpdatedAt` — час отримання деталей (`dataUpdatedAt` запису деталей), щоб свіжість рахувалася від нього, а не від монтування.
- Окремий ключ `recommendations-infinite`. Infinite- і звичайний запит не можуть ділити ключ, бо в них різна форма даних. Посторінкові `recommendationsQueryOptions` лишаються для інших сторінок.
- **Баг 4.1:** помилку дотягування показує `isFetchNextPageError` під сіткою з кнопкою повтору (`fetchNextPage()`), а `data.pages` лишаються. Помилка самого запиту (`isError` без даних) тут неможлива: є `initialData`.
- Ключ картки — `card.key` (`${media}-${id}`). Дублі між сторінками TMDB трапляються, тож картки дедуплікуються за `key` при склеюванні (`select`).
- Кнопка: `Button variant="line" loading={ isFetchingNextPage }`. Під час дозавантаження показано вже наявні картки, скелетонів немає. Кнопки немає без `hasNextPage` і до гідратації.
- 👤 **«Load more» без втрати секції** — `recommendationsInfiniteQueryOptions` і `Recommendations.tsx`. 🤖 кладе червоні тести: `getNextPageParam` (unit), RTL на MSW — друга сторінка додається, 500 на другу → 20 карток лишаються + повтор, остання сторінка → кнопки немає.

### D4. Відгуки — по 6 поверх сторінок TMDB по 20

```ts
reviewsInfiniteQueryOptions({ media, id })   // без мови, як і reviewsQueryOptions
```

- Стан `visible` (6, 12, …) — у компоненті. «Load more»: якщо отриманих відгуків (з непорожнім текстом) більше за `visible`, то `visible += 6`. Інакше, коли є `hasNextPage`, спершу `fetchNextPage()`, потім `+6`. Кнопки немає, коли показано всі отримані й наступної сторінки немає.
- Відгуки з порожнім текстом (`content.trim() === ''`) відфільтровує `visibleReviews(data)` (`src/components/details/visibleReviews.ts`, баг 5.2). Ним користуються і `Reviews`, і умова `hasReviews` сторінки (D2). Лічильник табу — `totalResults` TMDB (spec «Details section tabs»). Він може бути більшим за видиме на кількість порожніх; у фікстурі порожніх немає.
- Помилка дотягування — як у D3: показане лишається, є повтор. 🤖 повторює патерн користувача з D3.
- `visible` не в адресі: дозавантажене не переживає перезавантаження, як і в Recommendations.

### D5. Таби секцій — `<Link hash>` + `IntersectionObserver`

`src/components/ui/SectionTabs.tsx`: `<nav aria-label={ m.a11y_sections() }>` → посилання `<a href="#crew">`, після гідратації `onClick` → `navigate({ to: '.', hash: id, hashScrollIntoView: { behavior }, resetScroll: false })`.
- Без JS це звичайний якір, і браузер сам переходить до секції. З JS роутер оновлює `#` в адресі без перезапуску сторінки, а прокрутку робить `hashScrollIntoView`. `behavior` — `smooth`, під reduced motion `auto`, як у `CardRow`.
- **Не `<Link>`** (змінено на apply, 2026-12-16): `<Link>` сам ставить `aria-current="page"` активному посиланню, а на одній адресі «активні» всі пункти (`includeHash` робить активним пункт з `#` в адресі, навіть коли сторінку вже прокрутили далі). Пропом це не перебити, тож позначка поточної секції (`aria-current="true"` за `IntersectionObserver`) розійшлася б з ним. Обрано запасний шлях з Risks нижче — якір + `navigate`.
- Відступ під липкі хедер і таби — `scroll-mt-*` на секціях (60 хедер + 40 таби + 20). На mobile таби не липкі, тож `scroll-mt` лише під хедер.
- **Поточний пункт:** `IntersectionObserver` на секціях з `rootMargin` «смуга під табами» (`-120px 0px -60% 0px`). Поточною стає перша секція в смузі — та, що вгорі (spec: «секція, що зараз угорі видимої області»); не остання: під низькою секцією в смугу заходить і наступна, і позначка перескакувала б на неї. Без подій на кожен піксель (як у `CardRow`). Позначка — `aria-current="true"` + лінія лампи. До гідратації поточного пункту немає.
- Липкість: `md:sticky md:top-15 md:z-20`. Mobile — `overflow-x-auto edge-fade`.
- Секції самі кажуть табам, чи вони є: сторінка будує список табів з тих самих умов, що й рендер секцій (`sections.ts`: `{ id, label, count } | null` на кожну). Так таб і секція не розходяться. Пункти: `seasons`, `cast`, `crew`, `videos`, `networks` (TV, лічильник — кількість мереж, підпис `section_networks`), `companies` (лічильник — кількість компаній, підпис `section_production_companies`), `recommendations` (без лічильника), `reviews` (лічильник `totalResults`, другий аргумент `detailsSections`; `null` — пункту немає, D2). Creators пункту не має: він стоїть над табами.

**Альтернатива:** `role="tablist"` з панелями. Але секції — частини однієї сторінки, а не панелі, що підміняють одна одну. Посилання-якорі працюють без JS і дають адресу секції.

### D6. Відео: фасад + `<dialog>` у ui-kit

- **Прев'ю** (`VideoPreview`): `<a href="https://www.youtube.com/watch?v=…" target="_blank">` з кадром `https://i.ytimg.com/vi/<key>/mqdefault.jpg` (320×180) і `hqdefault.jpg` (480×360, обрізається `object-cover`) у `srcset`, `loading="lazy"`, play 60. Після гідратації `onClick` робить `preventDefault()` і відкриває модалку, тож без JS — YouTube (spec). Iframe і скриптів YouTube на сторінці немає (O10).
- **Модалка** (`src/components/ui/Modal.tsx` + `src/components/details/VideoDialog.tsx`): нативний `<dialog>` з `showModal()`, тож фокус-пастка, Esc, `::backdrop` і повернення фокуса на закритті дає браузер. Клік поза вікном — обробник `click`, коли `event.target === dialog`: `closedby="any"` Safari не знає. Прокрутку під модалкою зупиняє `html:has(dialog[open]) { overflow: hidden }` в `app.css`.
- `Modal` — каркас із дошки модалки епізоду: шапка (слот керування зліва + «Close»), тіло; desktop 800 по центру, mobile — `max-md:` прибитий донизу з ручкою. Зміна 9 візьме його для модалки епізоду.
- **Стан:** `openIndex: number | null` у `MediaDetailsPage`. Його ділять «Watch trailer» (індекс 0) і ряд прев'ю. Iframe `https://www.youtube-nocookie.com/embed/<key>?autoplay=1&rel=0` рендериться лише при відкритій модалці, з `key={ video.key }`. Закриття (подія `close`) → `null`, iframe розмонтовується, відтворення зупиняється.
- «Watch trailer» — `<a href="#videos">` (без JS — якір). Після гідратації клік відкриває модалку.
- Назва відео — `<h2 id>` і `aria-labelledby` діалогу.

### D7. Попап організації — `popover` + `@floating-ui/dom`

`src/components/details/OrganizationPopover.tsx`:
- Кнопка «i» — `<button popoverTarget={ panelId } aria-label={ m.a11y_about({ name }) }>`. `popover="auto"` дає Esc, клік поза панеллю, «один відкритий» і `aria-expanded` на кнопці без нашого коду. Кнопка рендериться після `useHydrated()`: без JS даних однаково не завантажити (spec).
- **Позиція:** на подію `toggle` (`newState === 'open'`) — `autoUpdate(button, panel, () => computePosition(button, panel, { placement: 'bottom', strategy: 'fixed', middleware: [ offset(8 + 6), flip(), shift({ padding: 20 }), arrow({ element: arrowEl }) ] }))`. На `closed` — cleanup. Панель у top layer, тож `overflow` карток її не обрізає. Ширина: desktop 320, на mobile — ширина картки: перед кожним `computePosition` панелі ставиться ширина картки (`cardRef`), а не кнопки; `size` middleware не потрібен, бо reference для нього — кнопка. Anchor positioning у Firefox немає — рішення master plan.
- **Дані:** `useQuery({ ...organizationQueryOptions({ kind, id, locale }), enabled: opened })`. `opened` стає `true` на першому `toggle` і більше не скидається, тож повторне відкриття бере кеш. Стани: `isPending` → «Loading…», `isError` → повідомлення + «Try again» (`refetch`), усі поля `null` → «No data». Порядок полів — WebSite, Headquarters, Parent company, опис (журнал 3.12).
- «i» відкритого попапа — білий: `[aria-expanded=true]` у класах.

**Альтернатива:** `<dialog>` або Radix Popover. Діалог модальний, а тут — ненав'язлива підказка. Radix — +65 KB заради того, що платформа вже вміє (O12).

### D8. `ExpandableText` і `<noscript>`

`src/components/ui/ExpandableText.tsx` — `<p data-expandable>` з `line-clamp-[n]` (`lines`, `mdLines`) + кнопка під ним (`aria-expanded`, `aria-controls`).
- Чи обрізано текст — `scrollHeight > clientHeight`, перевірка в `ResizeObserver` (шрифт, ширина). Кнопка рендериться лише після гідратації й лише для обрізаного тексту (spec «Short text»).
- **Без JS** — `<noscript><style>[data-expandable]{-webkit-line-clamp:unset;line-clamp:none;display:block}</style></noscript>` у `<head>` кореня (`__root.tsx`, `shellComponent`). Повний текст без кнопки. `<noscript>` у `<head>` зі `<style>` дозволений HTML.
- Рядки: Overview 5 / 9 (mobile / від 768), відгук 6, опис організації 4.

### D9. Hero

`src/components/details/DetailsHero.tsx`:
- **Бекдроп** — `TmdbImage kind="backdrop"`, `alt=""`, `sizes="100vw"` (ширини до `w1280`, O11), `fetchPriority="low"`, `loading="eager"`. Він декоративний під затемненням 85–92 %. Шари затемнення — `div` з градієнтами дошки. Повторювані значення — утиліта `hero-shade` в `app.css`, щоб не тягнути довгі `bg-[linear-gradient…]` у JSX.
- **Постер** — `TmdbImage kind="poster" priority`, `sizes` = `HERO_POSTER_SIZES` (`(min-width: 768px) 350px, 136px`), той самий у `tmdbPreloadLink` з `head`. Він LCP на desktop і mobile. Обгортка: `perspective-[1000px]`, внутрішній блок `preserve-3d animate-tilt` (keyframes `tilt` в `@theme`, 7 s alternate) із задньою пластиною й шаром відблиску (утиліта `poster-glint`). Під reduced motion загальне правило гасить анімацію, і постер стоїть рівно. У зміні 14 це fallback R3F-сцени з тими самими пропсами (`posterPath`, `title`).
- **Кільце User score** — SVG-коло 44 (mob 46): `stroke-dasharray` = `score / 10 × довжина` лампою, доріжка `white/10`. Число — `formatScore`, під підписом — `m.count_votes({ count })`. Без `score` плитки немає.
- **Плитки** — `StatTile`: число й підпис окремими рядками. Для лічильників TV — `formatNumber(count)` + нові повідомлення-підписи з множиною (`label_seasons_count` / `label_episodes_count`: «seasons», «сезонів» тощо — лише слово). `count_seasons` дає «5 сезонів» одним рядком і для плитки не годиться.
- **Соцмережі** — нові іконки в `src/components/icons/` (IMDb, Wikidata, Facebook, Instagram, X, TikTok, YouTube; inline SVG, `currentColor`), посилання 40×40 з `aria-label` = назва мережі (баг 9.3), `target="_blank" rel="noopener noreferrer"`. Назви — `SOCIAL_LABELS` (власні назви, не перекладаються).
- Крихти — наявний `Breadcrumbs`, h1 — свій (88 / 36 капсом), бо `PageHeading` має інший ритм.
- **Creators (TV)** — `HeroCreators` у hero: підпис `m.label_created_by()` (`<p>`, не заголовок: це частина hero, а не секція) + `<ul>` з `PersonRow` без `subtitle`. Від `xl` — колонка праворуч від інфо в спільній обгортці з `items-start`, тож верх панелі — по верху бейджів (`xl:basis-60`, скло); до `xl` — блок над кнопками в колонці інфо. Одна розмітка, місце — CSS (`order` / сітка), а не два рендери. Дошки є лише для 1440 і 390: межа `xl` (1320) — бо з колонкою 240 інфо лишається ≥ 520 лише від неї.

### D10. Crew, Cast, Creators

- **Порядок відділів:** `orderDepartments(crew)` — спершу Directing, Writing, Production (якщо є), далі як прийшло з даних (за кількістю людей). Назва відділу — `departmentLabel`. Посади — `jobs.join(', ')`, англійською (Non-Goal `i18n-routing`).
- **Згортання Crew** (одне на секцію, у `Crew`): колонки сітки явні — 1 / md 2 / lg 3 / xl 4 (≈ те, що давав `minmax(260px, 1fr)` на ширині контенту; так CSS знає, де кінчається перший ряд). Згорнуто — утиліта `crew-folded` (app.css): від md ховає відділи з другого ряду (`> :nth-child(n + 3)`, lg / xl відкривають 3-й / 4-й) і людей з четвертого (`li:nth-child(n + 4)`); на mobile — `[data-fold-mobile]`: `Crew` позначає людей, що йдуть після перших трьох підряд, і відділи, що цілком після них (з даних, тож SSR і гідратація збігаються). Одна «Show more» / «Show less» під сіткою — `Button variant="line"` по центру, як `LoadMore` (`expanded`, `controls` — нові пропси `Button`), після гідратації; на брейкпоінтах, де ховати нічого, обгортка `max-md:hidden` / `md:hidden` / `lg:hidden` / `xl:hidden`. Без JS — `<noscript>`-стиль `[data-collapsible]>div`, `[data-collapsible] li` (Відхилення 13).
- **Лічильники табів:** Cast — `cast.length` (люди вже злиті). Crew — кількість різних `id` у всіх відділах: людина в Directing і Writing — одна.
- **`PersonRow`** (`src/components/ui/PersonRow.tsx`): `<Link to="/people/$id">`, аватар 44 р12 (`TmdbImage kind="profile"` з `sizes="44px"` або `Initials`), ім'я 14/700, `subtitle` 12/500. Hover — `opacity-70` (журнал `.prow`). Його беруть Crew, Creators, у зміні 9 — модалка епізоду.
- **Cast** — `CardRow variant="cast"` + `PersonTile` (`subtitle` = `character`), `sizes` — новий `CAST_ROW_SIZES` (`(min-width: 1320px) 146px, (min-width: 768px) 12vw, 128px`).

### D11. Seasons і заглушки роутів

- `orderSeasons(seasons)`: номери ≥ 1 за зростанням, потім 0 (Specials). Невідомі поля не рендеряться.
- `SeasonCard` (`src/components/details/SeasonCard.tsx`) — `<Link to="/tv-shows/$id/season/$season">`, постер `sizes="(min-width: 768px) 95px, 80px"`.
- **Заглушки** (рішення користувача: «заглушка роуту»): `src/routes/movies/$id_.similar.tsx`, `src/routes/tv-shows/$id_.similar.tsx`, `src/routes/tv-shows/$id_.season.$season.tsx`. Суфікс `_` робить їх **невкладеними** в `$id`: сторінка деталей не мусить рендерити `<Outlet />`, а її `loader` не біжить на сторінці сезону. Заглушка — `params.parse` (той самий хелпер `parseId`, сезон — `^\d+$`) + `PageHeading` з крихтами. Зміни 8 і 9 вирішать, чи лишити невкладення (O5 — «читати поточний тайтл з кешу деталей» — працює й так, через `ensureQueryData`).
- Хелпер `parseId` / `parseSeason` (`src/lib/routeParams.ts`) кидає `notFound()`. Його беруть деталі, заглушки, а згодом Person.

### D12. Trending today і кеш

`trendingQueryOptions({ type: media, time: 'day', page: 1, locale })` — рівно вхід, який `/trending` будує для `?type=movie` (`time` за замовчуванням `day`, `page` 1). Ключ той самий, тож «All trending … today» не запитує (O6). Ряд — `CardRow variant="media"` з `MediaCard`, посилання — `ButtonLink variant="line"` на `/trending` з `search={ { type: media } }`.

### D13. Розкладка компонентів

```
src/components/details/
  MediaDetailsPage.tsx   — порядок частин, стан модалки відео, таби
  detailsQueries.ts      — фабрика опцій (D1)
  sections.ts(+test)     — які секції є, їхні id, підписи й лічильники (D5)
  DetailsHero.tsx, HeroPoster.tsx, ScoreRing.tsx, StatTile.tsx, SocialLinks.tsx
  Overview.tsx, Facts.tsx(+detailsFacts.ts: рядки фактів movie / tv)
  Seasons.tsx, SeasonCard.tsx, orderSeasons.ts(+test)
  Cast.tsx, Crew.tsx, orderDepartments.ts(+test)
  Videos.tsx, VideoDialog.tsx
  Recommendations.tsx    — 👤 (D3)
  Reviews.tsx, ReviewCard.tsx, visibleReviews.ts(+test: відгуки з текстом), LoadMore.tsx (низ Recommendations і Reviews)
  Organizations.tsx, OrganizationCard.tsx, OrganizationPopover.tsx
  HeroCreators.tsx       — Creators у hero (D9)
  TrendingToday.tsx
src/components/ui/  ExpandableText, SectionTabs, Modal, VideoPreview, PersonRow; CardRow — варіанти cast і videos
src/lib/routeParams.ts(+test), src/lib/imageSizes.ts (+HERO_POSTER, CAST_ROW, VIDEO_ROW, SEASON_POSTER)
```

`MediaDetailsPage` отримує готові `details` пропсом, як `HomeHero` (page-home D9). Тому його можна тестувати RTL без роутера даних. Трендам потрібна Query — `TrendingToday` бере `detailsQueries` сам. Відгуки сторінка читає сама (`useInfiniteQuery`, D2), бо з них будуються і секція, і пункт табу. Тому RTL-тест сторінки йде з `QueryClient` і MSW.

`CardRow`: нові варіанти — `cast: { list: 'md:gap-4', item: 'md:card-row-8' }`, `videos: { list: 'md:gap-6', item: 'basis-67.5 md:card-row-4' }`. Утиліти `card-row-4` / `card-row-8` — поруч із `card-row-5/6`. Mobile-ширина 270 (`basis-67.5`) — для відео, а не 128.

### D14. Повідомлення

Наявні: `field_*` (усі факти, Air date, Episodes, Rating, Created, Updated, Headquarters, Parent company, WebSite), `section_cast/crew/videos/recommendations/reviews/seasons/trending_today`, `count_votes/seasons/episodes`, `page_movie_description`, `page_tv_show_description`, `action_load_more`, `action_read_more/less`, `action_try_again`, `status_loading`, `status_no_data`, `media_movie`, `media_tv`.

Нові (en + uk): `section_overview`, `section_networks`, `section_production_companies`, `action_watch_trailer`, `action_similar_movies`, `action_similar_tv`, `action_all_trending_movies_today`, `action_all_trending_tv_today`, `action_watch_on_youtube`, `label_user_score`, `label_created_by` («Created by» / «Творці»), `label_runtime`, `label_seasons_count`, `label_episodes_count` (плюрали — лише слово), `a11y_sections`, `a11y_about` (`About {name}`), `a11y_previous_video`, `a11y_next_video`, `a11y_close`, `a11y_play_video` (`Play {name}`), `label_video_source` («YouTube»), `status_load_more_error`, `status_load_error` (помилка попапа організації: «Couldn’t load data…» — `status_load_more_error` говорить про «load more»), `media_tv_show` («TV show» — бейдж hero; `media_tv` «TV» лишається на картках). Перевірка — `src/lib/messages.test.ts`.

Підписи полів з двокрапкою (`field_release_date: "Release date:"`) у фактах-`dt` (дошка: без двокрапки, капсом) — нові ключі `fact_*` без двокрапки. Старі `field_*` з двокрапкою лишаються для рядків картки сезону («Air date: …»), де двокрапка є на дошці.

### D15. Дані й фікстури

Нових server fn немає. Нове в `src/tmdb/media.ts` — `recommendationsInfiniteQueryOptions` (👤) і `reviewsInfiniteQueryOptions` (🤖). Тест `media.test.ts` перевіряє `getNextPageParam` і ключі.

Фікстури (`scripts/record-tmdb-fixtures.ts`): `trending-movie-day` і `trending-tv-day` (en, uk), `tv-1396-reviews` (en). Їх треба записати, перш ніж MSW (`onUnhandledFrame: 'error'`) і мок e2e пустять сторінку TV. Схеми — у `fixtures.test.ts`. Ключ TMDB потрібен для перезапису: задача 🤖, але виконати її може лише машина з `.env`.

### D16. Тести

- **Vitest (node):** `routeParams` (валідні й невалідні id, сезон 0), `orderSeasons`, `orderDepartments`, `sections` (таби з даних 550 і 1396, порожні секції, Reviews за `reviewsTotal`), `visibleReviews`, `loader` роуту (👤 червоні: три запити паралельно, відгуки через `prefetchInfiniteQuery`), `facts` (рядки movie / tv, невідоме не потрапляє), infinite-опції (👤 червоні для рекомендацій), `head` роуту (👤 червоні).
- **Vitest (jsdom, RTL):** `MediaDetailsPage` на фікстурах 550 і 1396 (порядок секцій, факти, плитки, Specials останнім, Crew-відділи, TV-блоки), `Recommendations` (👤 червоні: додавання, помилка, кінець), `Reviews` (6 → 12 → 14, без оцінки), `MediaDetailsPage` з відгуками в кеші й з MSW 500 на відгуки (👤 червоні: пункт «Reviews 14» одразу; при помилці — без секції й пункту), `ExpandableText` (кнопка лише при обрізанні — стаб `ResizeObserver` і розмірів), `SectionTabs` (поточний пункт за подіями стаба `IntersectionObserver`), `Modal` / `VideoDialog` (відкриття, кроки, Esc, закриття знімає iframe; jsdom не має `showModal` — стаб у `tests/unit/dialog.ts`), `OrganizationPopover` (запит лише після відкриття, стани — jsdom не має Popover API, тож перевіряється обробник `toggle`; повна поведінка — в e2e), `PersonRow`, `CardRow` варіанти.
- **Playwright** `tests/e2e/details.spec.ts`: en/uk на 550 і 1396 (h1, порядок h2, факти, `<title>`); 404 на `/movies/abc` і `/tv-shows/999999999` (статус і SSR, і клієнтський перехід через посилання з `/e2e-titled`); desktop — таби липкі, клік → `#crew` і заголовок видно, 8 плиток Cast, 4 прев'ю; модалка (Watch trailer → 1 / 3, Next, Esc → фокус назад, iframe зник); попап (About Regency Enterprises → дані, Esc); Load more рекомендацій (40 карток) і відгуків (6 → 12 → 14); «All trending movies today» без `/_serverFn`; mobile 390 — нижня панель модалки, таби гортаються; без JS (повний опис, 6 відгуків, прев'ю — посилання на YouTube, немає «Load more» / «i»); reduced motion — постер без анімації; CDN-заголовок `/movies/550` ≤ 3600; відгуки вже в HTML відповіді (`request.get`); помилка відгуків — мок віддає 500 на відгуки окремого тайтла → сторінка без Reviews і пункту.
- **Наявні e2e:** `/movies/$id` і `/tv-shows/$id` як заглушки ніде не перевіряються, окрім переходу з картки (`lists.spec.ts`), — там перевірка h1 зміниться з `#id` на назву.

## Відхилення від дошок

1. **Таби прилипають під хедером** (`top: 60`), а не до верху вікна. На дошці хедер не липкий (`position: absolute`), у нас — липкий (`app-shell`).
2. **Відступи hero desktop — мінус 60 згори** (дошка: `padding-top: 92` від верху екрана під абсолютним хедером), як у page-home (Відхилення 11). Mobile — те саме для `margin-top: -188` від бекдропа h300.
3. **«Read more» — кнопка під текстом через 12**, а не «… Read more» в кінці рядка. Журнал каже обидва («у кінці» і «Read more: 12 від тексту»). Inline-кнопка в кінці обрізаного рядка потребує float-трюків або вимірювання символів, а кнопка під текстом працює з `line-clamp` як є.
4. **Crew — відділи TMDB окремо**, а не парами «Directing & Writing», «Camera & Editing», «Art & Costume», «Sound & Music» з дошки. Пари — групування дизайнера, якого TMDB не має: «Costume & Make-Up» вже один відділ, а Lighting і Crew не мають пари. Переклад відділів уже є (`tmdbLabels`).
5. **Cast — повний злитий список**, а не 10 (у Fight Club — 75). Ряд прокручується, фото — `lazy`.
6. **Відгуки — по 6** (рішення користувача 2026-12-15). Дошка показує 3.
7. **Модалка відео — нові дошки** `VideoModal` / `MobileVideoModal` (рішення користувача 2026-12-15). На `Detail` «Watch trailer» — лише якір `#videos`, і він лишився поведінкою без JS.
8. **Specials — останнім** серед сезонів. Дошка показує лише нумеровані сезони, а TMDB віддає Specials першим.
9. **Лого організації 50×50** (журнал «Картки компаній: лого 50×50 р12»), а не 56 з базового `.logo-tile`: пізніше правило дошки перекриває базове. «i» — 24 (журнал), а не 28.
10. **Кнопка «i» з'являється після гідратації**, ряди — з тим самим правилом, що стрілки (page-home D6). Без JS дані організації не завантажити.
11. **Дати відгуків — повним форматом** («Created: July 5, 2018», `formatDateTime` за Києвом), а не «Jul 18, 2026» з дошки: так само, як інші дати сторінки (факти, сезони), і сервер з браузером дають той самий рядок.
12. **Підпис рядка картки сезону не ламається** («Air date:» цілим), вузька картка переносить значення на наступний рядок. На дошці дати короткі («Mar 30, 2025») і вміщуються в рядок.
13. **Crew згортається до трьох рядів людей** — перший ряд відділів, по три в кожному, — з однією «Show more» / «Show less» по центру під секцією (рішення користувача 2026-12-16): на дошках відділи короткі, а в справжніх даних — десятки відділів і людей, секція розтягувалася на кілька екранів. Колонки сітки тепер явні (1 / 2 / 3 / 4), бо CSS мусить знати, де кінчається перший ряд. Решта — у HTML, ховає `crew-folded`; без JS `<noscript>`-стиль кореня показує всіх (`[data-collapsible]`), як у `ExpandableText` (D8).
14. **Соцмережі hero — кнопки як іконки хедера** (`iconButtonClasses`: рамка `white/10`, фон `white/8`, hover `white/16`; рішення користувача 2026-12-16), а не `.soc` дошок без фону з лого `.72`.

Звірка 10.1 (2026-12-16) виправила, а не записала сюди: блок бейджів і назви hero від md стояв праворуч (`self-end` з сітки mobile діяв у flex-стовпчику); картки сезонів мали ширину вмісту, а не колонки; на mobile User score серіалу тепер на весь ряд над парою плиток, як на `MobileTV` (у фільму — поруч з runtime, як на `MobileDetail`).

## Risks / Trade-offs

- [Відповідь чекає найповільнішого з трьох запитів TMDB; відгуки — окремий запит, і на промаху CDN він може додати до TTFB] → запити паралельні, тож додається лише різниця, а не сума; на влучанні CDN різниці немає. Заміри — 10.3; якщо помітно — стрімінг з fallback `null` (D2, альтернатива).
- [Помилка відгуків на сервері: запит з помилкою може не потрапити в дегідратований кеш, і браузер після гідратації запитає відгуки знову] → якщо цього разу успіх, секція й пункт табу з'являються внизу сторінки, нижче першого екрана. Рідкісний випадок; гідратація не розходиться (D2).
- [`hashScrollIntoView` + `scroll-margin` + липкий хедер: роутер може прокрутити до якоря до того, як `scroll-mt` врахується, або скинути прокрутку (`scrollRestoration: true`)] → `resetScroll={ false }`; e2e «клік по табу → заголовок видно під табами». Запасний шлях — `onClick` з `element.scrollIntoView()` і `history.replaceState` для `#`.
- [WebKit Playwright на macOS не рендерить `preserve-3d` (page-home, Risks)] → нахил постера звіряється вручну в Safari. e2e не залежать від вигляду постера.
- [`<dialog>` у jsdom без `showModal`, Popover API в jsdom немає] → стаби для RTL. Поведінка Esc, top layer і light dismiss — у Playwright (Chromium і WebKit).
- [`i.ytimg.com/vi/<key>/mqdefault.jpg` не існує для деяких відео: YouTube віддає сіру заглушку 120×90] → `object-cover` на тлі `surface`. Дрібна вада, не блокує.
- [Cast на 75 людей — 75 `<li>` з `lazy`-фото] → вантажаться лише ті фото, що біля видимої області. DOM ~75 вузлів-карток прийнятний. Ліміту немає, бо на дошці й у даних його немає.
- [Стан відео-модалки й `visible` відгуків губиться при перезавантаженні] → свідомо (Non-Goals). Дозавантажене — не адреса.
- [Фікстури трендів movie / tv і відгуків TV потребують ключа TMDB] → задача фікстур іде першою, а без `.env` її робить користувач (`node --env-file=.env scripts/record-tmdb-fixtures.ts`).
- [`initialData` infinite-запиту з деталей + `staleTime` доби: якщо деталі довго в кеші, рекомендації не перезапитаються] → так і задумано: клас `details` в обох. `initialDataUpdatedAt` прив'язує свіжість до деталей.

## Migration Plan

Заглушки `/movies/$id` і `/tv-shows/$id` замінюються сторінками. Нові невкладені заглушки Similar і сезону не впливають на наявні адреси. `lists.spec.ts`, що чекав h1 `#id` після переходу з картки, переходить на назву фільму. Нова залежність `@floating-ui/dom` — у `dependencies`. Відкат — revert комітів зміни.

## Що тут вчити

- **Параметри шляху й 404.** `params.parse` проти `validateSearch`: чому `notFound()` з `parse` доходить до сторінки «не знайдено», а з `validateSearch` — ні (порівняй `src/lib/listSearch.ts` з `src/lib/routeParams.ts`). Router → Guide → «Path Params», «Not Found Errors».
- **`head` з `loaderData`.** Ізоморфний `head`, preload LCP-картинки через `links`. Router → «Document Head Management».
- **Що чекати в `loader`.** `ensureQueryData` (кидає — сторінка помилки) проти `prefetchQuery` / `prefetchInfiniteQuery` (не кидає — помилка лишається станом запиту в кеші); `Promise.all` замість `await` по черзі. Чому `useInfiniteQuery` на сервері одразу має дані (кеш, який наповнив `loader`, дегідратує `@tanstack/react-router-ssr-query`). Чому тренди мусять встигнути до заголовків відповіді (D2, CDN) і чим стрімінг відгуків тут гірший. Query → Reference → `QueryClient`; Router → «Data Loading», «Integrations → TanStack Query». Подивитися: `curl -s localhost:3000/movies/550` — відгуки вже в HTML.
- **Infinite queries.** `infiniteQueryOptions`, `initialPageParam`, `getNextPageParam`, `initialData` з іншого запиту + `initialDataUpdatedAt`, `isFetchNextPageError` проти `isError`. Query → «Infinite Queries», «Initial Query Data».
- **Нативні модалки й попапи.** `<dialog>.showModal()` (top layer, `::backdrop`, фокус) проти атрибута `popover` (light dismiss, `popovertarget`, подія `toggle`). Позиція — `@floating-ui/dom` (`computePosition`, `autoUpdate`, middleware). MDN → «The Dialog element», «Popover API»; floating-ui.com → «computePosition».
- **Фасад для важких вбудовувань.** Чому iframe YouTube — 0.5–1 MB JS, і як прев'ю-посилання дає і продуктивність, і роботу без JS (web.dev → «Lazy load third-party resources with facades»).
- **Scrollspy без `onScroll`.** `IntersectionObserver` з `rootMargin`-смугою. `scroll-margin-top` під липкий хедер.
- **`line-clamp` + вимірювання.** Як дізнатися, що текст обрізано (`scrollHeight` / `clientHeight`, `ResizeObserver`), і `<noscript>`-стиль як прогресивне покращення.
