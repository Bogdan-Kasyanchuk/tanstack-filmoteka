---
paths:
  - "src/components/details/**"
  - "src/routes/movies/*id.*"
  - "src/routes/tv-shows/*id.*"
  - "src/lib/routeParams*"
  - "src/lib/deviceOrientation*"
  - "src/components/ui/ExpandableText*"
  - "src/components/ui/SectionTabs*"
  - "src/components/ui/SectionTitle*"
  - "src/components/ui/PersonRow*"
  - "src/components/ui/VideoPreview*"
  - "tests/e2e/details.spec.ts"
  - "tests/e2e/poster-tilt.spec.ts"
---

# Сторінки деталей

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
- **Текст відгуку** — `content: TextRun[]` (`{ text, strong?, em? }`), а не рядок:
  markdown і HTML авторів розбирає `parseReviewText` (`src/tmdb/schemas/reviewText.ts`)
  на сервері, у `transform` схеми; `ReviewCard` дає `<strong>` / `<em>`, без
  `dangerouslySetInnerHTML`. `[]` — тексту немає, картки теж. Розбір навмисно
  не CommonMark (`f**k`, `***½` — текст) і лінійний за часом: новий вираз —
  новий рядок у тесті на час.
- **UI kit, нове**: `Modal` (нативний `<dialog>` + `showModal()`),
  `ExpandableText` (`line-clamp` + `ResizeObserver`; без JS `<noscript>`-стиль
  кореня знімає обрізання з `[data-expandable]`), `ModalStepper` (← N / M → у шапці
  модалок відео й фото; на краю переводить фокус на протилежну стрілку),
  `SectionTabs` (якорі +
  `navigate` з `hashScrollIntoView`, поточний — `IntersectionObserver`),
  `PersonRow`, `VideoPreview` (без JS — посилання на YouTube), `SectionTitle`.
  Попап організації — `popover="auto"` + `@floating-ui/dom`, дані — після
  першого відкриття.
- **Crew** (`gallery-viewer-and-crew`, D6): згорнутий тримає в DOM чотири відділи по
  три людини (найширший вигляд, xl), зайве на вужчих екранах ховає `crew-folded` і
  `data-fold-mobile`. Решту монтує одна «Show more» (`crew-lazy` —
  `content-visibility`; поля 6 px — під зовнішню обводку `PersonRow`). Без JS решта
  — у `<noscript>`: люди відділу другим списком, відділи — прямо в сітці
  (`display: contents` і зняття приховування з `[data-collapsible]` —
  `NO_SCRIPT_CSS`). Не повертати всіх у DOM: у «Avatar» це 986 посилань.
- **Нахил постера** (`poster-tilt`; ui-kit «Hero poster tilt») — `HeroPoster` +
  `usePosterTilt(ref)`, спільний для деталей, сезону й людини:
  - курсор діє в усьому `<section data-tilt-area>` — новому hero з `HeroPoster`
    поставити цей атрибут (без нього діє лише над самим постером);
  - два шари: `animate-tilt` похитується, `poster-follow` у ньому нахиляється.
    `--sway` на обгортці — вага похитування, 0 на час нахилу. Перемикається
    миттєво, а стрибок ховає FLIP у хуку (`switchSmoothly`). Не замінювати на
    `transition: --sway` з `@property`: Firefox не показує переходу змінної в
    keyframes, і постер стрибає на 16°;
  - хук пише змінні прямо в `style`, без стану React і `requestAnimationFrame`;
    кути — чисті функції в `posterTilt.ts`;
  - датчик — лише без миші й поки постер на екрані; нейтраль — де пристрій
    тримали, 3 s спокою — нова нейтраль і похитування;
  - дозвіл — `src/lib/deviceOrientation.ts`: тиха спроба, далі один запит із
    дотику до постера. «Рішення ще немає» iOS віддає відхиленим промісом,
    Chromium — відповіддю `prompt`; це не відмова;
  - тест, що рендерить hero, потребує `stubMatchMedia()` і
    `stubIntersectionObserver()`; e2e датчика — `grantPermissions` і портретний
    `screen`.
- **Тести:** server fn у Vitest не працюють — тест, що рендерить infinite-запит,
  підміняє його `queryFn` на `load*` (`vi.mock('@/tmdb/media')`, зразок —
  `Reviews.test.tsx`). e2e — `tests/e2e/details.spec.ts`; сценарії мока TMDB —
  `tests/e2e/tmdb-mock/scenarios.ts` (`REVIEWS_FAIL_ID`: деталі 550, відгуки
  500); посилання «Invalid movie id» і «Missing TV show» в `/e2e-titled` — для
  клієнтських 404.
