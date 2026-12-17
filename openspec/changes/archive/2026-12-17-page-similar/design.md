## Context

Мотивація — `proposal.md`. Вимоги — `specs/similar-page/spec.md`.

**Стан після `page-movie-tv-details`:**
- `src/routes/movies/$id_.similar.tsx` і `src/routes/tv-shows/$id_.similar.tsx` — заглушки: `params` з `parseId` уже є, у крихтах замість назви `#<id>`, `loader`, `validateSearch` і `head` немає. Коментар у заглушці лишає зміні 8 вибір, чи бути роуту вкладеним.
- Шар даних готовий (`src/tmdb/media.ts`):
  - `mediaDetailsQueryOptions({ media, id, locale })`, ключ `['tmdb', 'media-details', input]`. Деталі вже несуть `title`, `posterPath`, `backdropPath`, `date`, `score`, `adult`, `genres` і `hasSimilar` (`similar.total_results > 0` з `append_to_response`);
  - `similarQueryOptions({ media, id, page, locale })` → `Page<MediaCard>`. `loadSimilar` кидає `notFound()` на порожню сторінку понад першу (`ensurePageInRange`), `totalPages` обрізано до 500, клас `details`.
- `detailsQueries(media, id)` (`src/components/details/`) будує вхід деталей з `getLocale()` у момент виклику. Сторінка схожих мусить дати рівно той самий ключ.
- Патерн search — `src/routes/movies/index.tsx`: `validateSearch` (zod) + `stripSearchParams` + `onError: notFoundOnInvalidSearch` + `loaderDeps`. `listTitle(section, filters, page)` дає «Section: filter, page N».
- UI kit: `Breadcrumbs`, `Badge` (`accent` / `neutral` / `adult`, `md` h24/14 і `sm` h20/12), `TmdbImage` (`poster` 92…780, `backdrop` 300/780/1280; бекдроп сам іде з `fetchpriority="low"`), `CardGrid`, `MediaCard`, `FIRST_ROW`, `Pagination` (page 1 без `page`), `SectionTitle` (h2, 48 / 42 / 32), іконки `Star`, `ChevronRight`.
- Меню й таб-бар позначають розділ через `<Link activeOptions={ { includeSearch: false } }>` без `exact`, тож `/movies/550/similar` уже підсвічує Movies.
- Фікстури: `movie-550` і `tv-1396` обома мовами, `movie-550-similar-p2` (en, uk; TMDB пише 1001 сторінку, після схеми лишається 500). Першої сторінки схожих немає ні для фільму, ні для серіалу.

**Канвас «Filmoteka Redesign» `1797434274-96df`** (2026-12-17). Дошки `Similar`, `SimilarTV`, `MobileSimilar`, `MobileSimilarTV`, журнал `handoff` («СТОРІНКИ → Similar»), `handoff2` («Бейджі», «Звірка 29.11»). На старті apply — перечитати дошки й журнал. Якщо версія інша, звірити й записати нову сюди.

Що з дошок береться:
- **desktop:** контейнер 1280 → крихти 16/20 «Movies / Hope / Similar» → 20 → картка тайтлу → 40 → h1 «Similar movies» (Fira 48, на 768 — 42) → 20 → сітка 5 колонок → пагінація (32);
- **картка desktop:** рамка `white/8`, радіус 16, падінг 20, gap 20, в один ряд з переносом:
  - постер 80 (2:3, радіус 12);
  - інфо-стовпчик (gap 12): назва Manrope 700 32 → бейджі `md` → жанри 14 `muted` через « • »;
  - праворуч, по центру по вертикалі, «Back to movie ›» accent 16/700;
- **картка mobile:** падінг 12, gap 12, постер 60. Інфо (gap 8): назва 24 → бейджі `sm` → жанри 12 → «Back to movie ›» 14, під жанрами;
- **фон картки:** бекдроп з `blur(24px) saturate(1.2) brightness(.55)`, розтягнутий на −40 px за краї; поверх градієнт `bg` .85 → .35 зліва направо;
- **mobile:** крихти 14/16, h1 32, сітка `mgrid3`. Таб-бар підсвічує розділ;
- **бейджі:** тип — accent («MOVIE» / «TV SHOW»), рік і рейтинг (★) — нейтральні, 18+ — червоний.

## Goals / Non-Goals

**Goals:**
- дві адреси, один компонент сторінки й одна фабрика запитів;
- назва й картка тайтлу з того самого запису кешу, що на деталях (O5);
- 404 на все, що не дає непорожньої сторінки схожих, і на SSR, і при переході;
- документ цілком із сервера; CDN-кеш класу `details`.

**Non-Goals:**
- «Load more» замість пагінації (рішення користувача 2026-12-17: сторінки);
- зміни шару даних чи нові операції TMDB: окремий легкий запит «лише назва тайтлу» не робимо (D2);
- вкладений роут `/movies/$id` як layout для деталей і схожих (D3);
- фільтри на сторінці схожих. Запис журналу «Similar: фільтри → сітка 20» описує відступ, а фільтрів на дошках немає.

## Decisions

### D1. Роути тонкі, сторінка одна — `SimilarPage`

`src/components/similar/SimilarPage.tsx` отримує `media`, `id`, `page` і сама читає обидва запити через `useSuspenseQuery(similarQueries(...))`. Роути відрізняються лише `media` і шляхом. Це той самий розклад, що `MediaDetailsPage` / `MediaListPage` (O9).

Альтернатива — передавати дані з роуту пропсами, як `MediaListPage`. Відкинуто: картці тайтлу й сітці потрібні два різні запити, і `useSuspenseQuery` всередині сторінки тримає ключі в одному місці, у фабриці.

### D2. Фабрика `similarQueries(media, id, page)` і спільний ключ деталей (O5)

`src/components/similar/similarQueries.ts`:

```ts
export function similarQueries(media: Media, id: number, page: number) {
    const locale = getLocale();

    return {
        details: mediaDetailsQueryOptions({ media, id, locale }),
        similar: similarQueryOptions({ media, id, page, locale })
    };
}
```

Мова береться в момент виклику (i18n-routing, D2). Вхід деталей — рівно `{ media, id, locale }`, як у `detailsQueries`. Ключ збігається, тож:
- перехід деталі → схожі бере деталі з кешу (`staleTime` доба) і робить лише запит схожих;
- перехід назад на деталі не запитує деталі (тренди й відгуки там свої);
- тест фабрики звіряє `queryKey` деталей з `detailsQueries(media, id).details.queryKey`, щоб ключі не розійшлися мовчки.

Альтернативи:
- **окремий легкий запит «назва тайтлу».** Менший HTML при прямому заході, але завжди +1 запит при переході з деталей. Плюс нова операція, схема й фікстури, а O5 якраз про те, щоб такого запиту не було. Відкинуто;
- **сирий `fetchQuery` у `loader`.** Нічим не кращий за `ensureQueryData`: свіжі дані з кешу той теж не перезапитує. Відкинуто.

Ціна: при прямому відкритті в HTML дегідратується вся view model деталей, з кастом, крю й відео (Risks).

### D3. Роут лишається невкладеним (`$id_`)

`$id_.similar.tsx` — окремий роут: `loader` деталей (тренди, відгуки) тут не біжить, а `MediaDetailsPage` не потребує `<Outlet />`.

Альтернатива — `movies/$id/route.tsx` як layout (`params` + `loader` деталей + `<Outlet />`), а деталі й схожі як дочірні `index` і `similar`. Назва тоді прийшла б із `loaderData` батька. Відкинуто: ділити деталі вже вміє кеш Query (D2), а layout змусив би переносити `loader` деталей, написаний у зміні 7, і розщепити його на «спільне» й «лише деталі» без вигоди для користувача.

### D4. Search і `loader`

```ts
validateSearch: z.object({ page: page.default(1) }),
search: { middlewares: [ stripSearchParams({ page: 1 }) ] },
onError: notFoundOnInvalidSearch,
loaderDeps: ({ search }) => ({ page: search.page }),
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
}
```

- **Паралельно, а не по черзі.** Деталі не потрібні, щоб запитати схожі. Перевірка `hasSimilar` після обох запитів марнує один запит лише на рідкісній прямій адресі тайтлу без схожих, а звичайний шлях не платить зайвою затримкою.
- **Дві умови 404:**
  - `hasSimilar` — та сама ознака, за якою деталі ховають кнопку Similar (spec «Similar page not found»);
  - `results.length === 0` — страховка на випадок, коли `append_to_response` і окремий ендпоінт розійдуться. Для `page > 1` порожню сторінку вже ловить `ensurePageInRange` на сервері.
- **`notFound()` з `loader`** роутер показує як `notFoundComponent` і на SSR (статус 404), і при клієнтському переході. Обгортати його, як помилку `validateSearch`, не треба.
- **`loader` повертає деталі**, бо `head` потрібна назва. Схожі сторінка читає з кешу сама (D1).
- **Альтернатива — перенести «порожня перша сторінка → 404» у `loadSimilar`.** Відкинуто: `ensurePageInRange` спільний з рекомендаціями й списками, а питання «чи є сторінка схожих» належить сторінці, не шару даних.

### D5. `head` — з `loaderData` і `match.search`

```ts
head: ({ loaderData, match }) => loaderData
    ? { meta: seo({
        title: listTitle(m.section_similar_movies(), [ loaderData.title ], match.search.page),
        description: m.page_similar_movies_description({ title: loaderData.title })
    }) }
    : {}
```

- `loaderData` буває `undefined`, коли `loader` кинув (404). Тоді `{}`, як на деталях.
- Номер сторінки береться з `match.search` (адреса), а не з `loaderDeps`, як на списках (page-lists, D5).
- `listTitle` дає «Similar movies: Fight Club, page 2». Нової функції не треба.
- Preload постера не робимо. LCP тут — перший ряд сітки (`priority` через `FIRST_ROW`), а постер картки тайтлу займає 80 px і йде `eager`, без `fetchpriority="high"`.

### D6. Картка тайтлу — `SimilarTitleCard`

`src/components/similar/SimilarTitleCard.tsx`, пропс — деталі (`MediaDetails`).
- **Посилання.** Уся картка — `<Link to="/movies/$id">` чи `<Link to="/tv-shows/$id">` (за `media`). Доступне ім'я — текст посилання: назва, бейджі, жанри, «Back to movie». Це правило карток проекту, тому постер має `alt=""`, як у `MediaCard`.
- **Фон.** `TmdbImage kind="backdrop"` з `sizes="300px"`: розмитому фону більша ширина не потрібна, тож браузер бере `w300`, `alt=""`, низький пріоритет. Розмиття й градієнт — класи з дошки. Без `backdropPath` фон картки — `bg-panel` без зображення, без порожнього `<img>`.
- **Постер.** `TmdbImage kind="poster"`, `sizes` — нова константа `SIMILAR_POSTER_SIZES` у `imageSizes.ts` (`(min-width: md) 80px, 60px`). Без постера — `NoImage`, як у картках.
- **Бейджі.** `Badge` `sm` на mobile, `md` від `md`, як на дошках:
  - тип — `media_movie` / `media_tv_show` в акцентному тоні;
  - рік — `formatYear(date)`;
  - 18+ — тон `adult`;
  - рейтинг — `formatScore` + `Star` (`aria-hidden`).

  Невідоме значення не рендериться.
- **Жанри.** `genres.join(' • ')`. Порожній масив — без рядка.
- **Mobile і desktop.** Розклад перемикається на `md`: на mobile «Back to …» стоїть під жанрами, від `md` — окремим стовпчиком праворуч, по центру. Розмітка одна, порядок і позиція задаються класами.

Альтернатива — винести картку в ui-kit. Відкинуто: вона потрібна лише цій сторінці. Якщо схожа з'явиться на сезоні (зміна 9), її можна буде перенести тоді.

### D7. Розклад сторінки без `ListLayout`

`ListLayout` не підходить: у ньому немає картки між крихтами й h1, є підзаголовок, якого тут немає, і h1 там розміру `PageHeading` (72 / 56 / 44), а на дошках Similar — 48 / 42 / 32.

`SimilarPage`:
- `CONTAINER` → `Breadcrumbs` (з тими ж відступами, що в `PageHeading`: `pt-4 md:pt-8`) → `mt-5` картка → `mt-10` h1 → `mt-5` `CardGrid` з `MediaCard` (`CARD_GRID_SIZES`, `priority` для `FIRST_ROW`) → `Pagination`;
- h1 — класи `SectionTitle`, але тег `h1`. `SectionTitle` отримує необов'язковий проп `as: 'h1' | 'h2'` (за замовчуванням `h2`), щоб розміри заголовка не дублювалися.

### D8. Повідомлення

- Нові ключі в обидва файли:
  - `action_back_to_movie`: «Back to movie» / «До фільму»;
  - `action_back_to_show`: «Back to show» / «До телешоу».
- Виправлення en:
  - `section_similar_tv`: «Similar tv shows» → «Similar TV shows»;
  - `page_similar_tv_description`: «Similar tv shows to {title}.» → «Similar TV shows to {title}.»

  uk не змінюється.
- Остання крихта — наявний `page_similar_title` («Similar» / «Схожі»).

### D9. Фікстури й мок e2e

- **Нові записи в `scripts/record-tmdb-fixtures.ts`:** `movie-550-similar-p1` і `tv-1396-similar-p1`, обома мовами. Схема для обох у `fixtures.test.ts` — `pageOf(mediaCard(media))`. `movie-550-similar-p2` уже є, тож e2e пагінації йде на фільмі.
- **`lookup` і `page`** (додано в apply). Раніше `lookup` не зважав на `page`: «по одному запису на ресурс». Тепер у `movie/550/similar` два записи (p1, p2), тож спершу береться запис саме цієї сторінки, а якщо його немає — будь-який запис ресурсу, як раніше (`/movies?page=2` отримує p1). Тест — `lookup.test.ts`.
- **Сценарій мока `SIMILAR_NONE_ID`** (`tests/e2e/tmdb-mock/scenarios.ts`): деталі — фікстура `movie/550` з `similar: { page: 1, results: [], total_pages: 0, total_results: 0 }`, а схожі — порожня сторінка. Окремий id, щоб паралельні тести на 550 цього не бачили, як `REVIEWS_FAIL_ID`.

### D10. Тести

- **Vitest, роут `movies/$id_.similar` (червоні для 👤 3.x)**, опції як чисті функції, за зразком `movies/$id.test.ts`:
  - `validateSearch`: дефолт `page: 1`, відмова на `abc` / `0` / `501`;
  - `loader` з підставним `ensureQueryData`, що віддає дані `loadMediaDetails` / `loadSimilar` на MSW (server fn у Vitest не працюють; прийом з `movies/$id.test.ts`):
    - просить обидва ключі разом (проміси тест відпускає сам);
    - повертає деталі;
    - кидає `notFound()` для `hasSimilar: false` і для порожньої першої сторінки;
  - `head`: заголовок з `page`, опис, `{}` без `loaderData`.
- **Vitest, решта:**
  - `similarQueries`: ключ деталей дорівнює ключу з `detailsQueries`;
  - `SimilarTitleCard` (RTL): посилання на деталі мовою сторінки, бейджі без `null`, `alt=""`, «Back to show» для TV;
  - `SimilarPage` (RTL на фікстурах): порядок частин, ключі карток.
- **Playwright `tests/e2e/similar.spec.ts`:**
  - en і uk;
  - desktop і mobile (крихти, картка, h1, сітка, таб-бар);
  - 404: `abc`, `?page=abc`, `?page=501`, `SIMILAR_NONE_ID`; і при клієнтському переході з `/e2e-titled`;
  - `<title>` з `page`;
  - CDN-заголовок доба;
  - перехід «Similar movies» з деталей без запиту деталей на `/_serverFn` (як e2e головної «Show all»);
  - без JS: пагінація й картка-посилання.

## Відхилення від дошок

1. **Фон картки без бекдропа.** Дошка показує лише випадок з бекдропом. Без нього картка лишається на `bg-panel` з рамкою `white/8`. Постер як фон не підставляємо: розмитий вертикальний постер дає інший тон, ніж розмитий кадр.
2. **h1 через `SectionTitle`.** Розміри ті самі, що на дошці (48 / 42 / 32). Тег змінено пропом, нового компонента немає.
3. **Пагінація — посилання.** На дошці це `<button>`, а в проекті `Pagination` дає посилання (ui-kit), щоб сторінки працювали без JS. Розміри й вигляд ті самі.

## Risks / Trade-offs

- **[Важкий HTML при прямому заході]** Дегідратується вся view model деталей. Для 550 сирий TMDB має ~190 KB, а view model значно менша, бо crew злитий і поля обрізані. Але каст, крю й відео все одно потрапляють у HTML, хоч Similar їх не показує. → Прийнято: це той самий запис, що перевикористовується при переході на деталі. Розмір документа `/movies/550/similar` заміряти в apply і записати сюди. Якщо вийде понад ~150 KB, повернутися до легкого запиту (D2, альтернатива).

  **Замір 2026-12-17** (`yarn dev`, справжній TMDB): `/movies/550/similar` — 103 355 B без стиснення, 22 618 B gzip; `/tv-shows/1396/similar` — 74 004 / 13 329 B. Для порівняння: `/movies/550` — 412 566 / 58 402 B, `/movies` — 61 675 / 8 412 B. Нижче порогу, легкий запит не потрібен.
- **[Запит схожих марнується для тайтлу без схожих]** Паралельний `loader` питає схожі й тоді, коли `hasSimilar` false. → Таку адресу застосунок не дає (кнопки немає), лишаються тільки ручні адреси. Цей запит закешує CDN.
- **[`hasSimilar` і ендпоінт розійшлися]** → Друга умова `results.length === 0` (D4).
- **[Ключ деталей розійдеться з `detailsQueries`]** Тоді O5 мовчки зламається, тобто з'явиться другий запит. → Тест фабрики (D2) і e2e «без запиту деталей».

## Migration Plan

Немає: заглушки замінюються сторінками, адреси ті самі. Деплой — preview PR, перевірка `node scripts/check-deploy.ts <url>` на `/movies/550/similar` (статус, `<title>`, CDN-заголовок).

## Що тут вчити

- **`notFound()` з `loader` за умовою в даних.** Від `notFound()` з `params.parse` (зміна 7) і з `onError` (зміна 5) він відрізняється тим, що даних тут уже дочекалися: «не знайдено» вирішує вміст відповіді, а не форма адреси. Документація: [Not Found Errors](https://tanstack.com/router/latest/docs/framework/react/guide/not-found-errors). Дивись D4 і `src/routes/movies/$id_.similar.tsx`.
- **`head` з двох джерел.** `loaderData` дає назву, `match.search` — номер сторінки. Чому номер не з `loaderDeps`: [Document Head Management](https://tanstack.com/router/latest/docs/framework/react/guide/document-head-management) і page-lists, D5.
- **Спільний кеш через однаковий `queryKey`.** Дві сторінки, дві фабрики, один запис. `ensureQueryData` не ходить у мережу, поки дані свіжі. Документація: [Query Keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys), [`ensureQueryData`](https://tanstack.com/query/latest/docs/reference/QueryClient#queryclientensurequerydata). Дивись `similarQueries.ts` і тест ключа.
- **Невкладені роути (`$id_`)** і різниця між «спільні дані через layout» та «спільні дані через кеш». Документація: [Non-Nested Routes](https://tanstack.com/router/latest/docs/framework/react/routing/routing-concepts#non-nested-routes). Дивись D3.
- **Паралельний `loader` з умовою після `Promise.all`.** Чому ціна марного запиту на рідкісному шляху менша за послідовну затримку на звичайному. Дивись D4.
