## Context

Мотивація — `proposal.md`. Вимоги — `specs/list-pages/spec.md`, `specs/ui-kit/spec.md`.

**Стан після `app-shell-design-system`:**
- `src/routes/movies/index.tsx`, `tv-shows/index.tsx`, `people/index.tsx` — заглушки: `PageHeading` без даних. `loader`, `validateSearch` і `head` там навмисно немає, це матеріал 👤-задачі цієї зміни. Роуту `/trending` немає.
- Шар даних готовий (`src/tmdb/lists.ts`):
  - `mediaListQueryOptions({ media, type, page, locale })` — переліки типів зараз інлайн у `mediaListInput`;
  - `peopleListQueryOptions({ page, locale })`;
  - `trendingQueryOptions({ type, time, page, locale })`.
  - Усі — клас `list`, `cacheFor('list')` у `loadX`.
- `ensurePageInRange` кидає `notFound()`, коли `page > 1`, а TMDB повернув порожні `results`.
- UI kit: `PageHeading`, `CardGrid`, `MediaCard`, `PersonCard`, `MultiCard`, `Pagination`. Посилання `Pagination` будуються як `to="."` + `search: prev => ({ ...prev, page })`, page 1 → `undefined`.
- `src/routes/index.tsx` — зразок патерну: фабрика `queryOptions` з `getLocale()` у момент виклику, `loader` → `ensureQueryData`, компонент → `useSuspenseQuery`. Там же константа `FIRST_ROW = 5`.

**Роутер 1.171 / router-core 1.172** (перевірено в `node_modules`):
- `validateSearch` приймає zod-схему напряму (Standard Schema). Посилання типізуються **вхідним** типом схеми, компонент — вихідним.
- Помилку з `validateSearch` роутер загортає в `SearchParamError` (`router.js`, `matchRoutes`). Навіть кинутий звідти `notFound()` стає `SearchParamError` з `cause`, і виходить сторінка **помилки**, а не 404.
- Помилку валідації роутер передає в `route.options.onError`. Якщо `onError` кидає `notFound()`, результат — «не знайдено» (`load-server.js` / `load-client.js`, `normalizeError`). Так працює і SSR, і клієнтський перехід.
- `loaderDeps` входить у `matchId`. Без нього зміна search не перезапускає `loader`.
- `stripSearchParams(defaults)` — search middleware, що прибирає значення за замовчуванням з **побудованих** посилань (`searchMiddleware.js`). На розбір вхідної адреси він не впливає.
- `head({ match, loaderData, matches })` виконується й на клієнті при кожній навігації; `match.search` — уже валідований search.

**Мок TMDB для e2e** зіставляє лише шлях, `language` і `append_to_response`. На будь-яку `page` він віддає ту саму фікстуру, тож порожньої сторінки «за межами» в e2e не буває.

**Канвас «Filmoteka Redesign» `1797240528-36ba`** (2026-12-14, та сама версія, що в `app-shell-design-system`). Звірено з дошками `Movies`, `MobileMovies`, `TVShows`, `MobileTVShows`, `People`, `MobilePeople`, `Trending`, `MobileTrending` і журналом (`handoff`, `handoff2`).

Що звідти береться:
- **Порядок:** крихти → 20 → h1 72 / 44 → 12 → підзаголовок 16 / 14 → 20 → фільтри → 20 → сітка → 32 / 20 → пагінація. Перші три вже робить `PageHeading`, сітку й пагінацію — `CardGrid` і `Pagination`.
- **Фільтри desktop** (`.seg`): група `role="group"` з `aria-label`, `inline-flex wrap`, pad 4, радіус 999, фон `#16161d` (`panel`), рамка `.06`. Сегмент: `min-height 40`, pad 8/16, радіус 999, 14/600, колір `#b4b4c0`, hover білий; поточний — фон білий, текст `#0b0b0f`. Групи в ряд, gap 16, з переносом.
- **Фільтри mobile** (`.mchip`): кожна група — окремий рядок, gap між рядками 8. Рядок `overflow-x: auto`, pad 0/20 (на всю ширину екрана), без скролбару, маска `transparent 0 → #000 20px … #000 calc(100% − 40px) → transparent`. Чип: h40, pad 0/16, радіус 999, рамка `.1`, 14/600, колір `#c8c8d2`; hover фон `.08` і рамка `.2`; поточний — білий фон і рамка, текст `#0b0b0f`. Журнал «Звірка 29.11»: активний чип 600.
- **Підзаголовки** — тексти зі старого `TitleText` (є ключі `section_*_movies`, `section_*_tv`). Trending — `page_trending_today_description` / `…_this_week_…`.
- **Trending:** h1 «Trending», групи «Period» (Today / This week) і «Type» (All / Movies / TV Shows / People). Змішана сітка: медіа-картки й картки людей («Person · Acting», ініціали без фото). Таб-бар на Trending без активної вкладки (журнал, «Звірка 29.11»).
- **People:** сітка `PersonCard` («Person · Acting» / «Directing» / «Writing»), без фільтрів.

## Goals / Non-Goals

**Goals:**
- Патерн роуту сторінки — `validateSearch` → `onError` → `loaderDeps` → `loader` → `head` → `useSuspenseQuery`. Він однаковий на чотирьох роутах і стає зразком для змін 6–11.
- Movie і TV — один вигляд сторінки з конфігом за `media`, без близнюків (O9).
- Кожен сценарій spec має тест. Vitest: схеми search, опції роуту Movies, `SearchParamTabs`, заголовок документа. Playwright: сторінки en/uk, desktop/mobile, без JS.

**Non-Goals:**
- **Канонічні редиректи.** Явні `?type=now_playing` чи `?page=1` показують той самий вміст і не перенаправляються. Сайт не індексується, а посилання застосунку таких адрес не створюють.
- **Фільтр жанрів, сортування, рік** — їх немає ні в старому проекті, ні на дошках.
- **Пошук** зі своїми фільтрами й `adult` — зміна 11. `SearchParamTabs` там перевикористовується, а таби з лічильниками — окремий варіант тієї зміни.
- **Ряди й «Show all…» на головній** — зміна 6. Вона лише послатиметься на `/trending` і `/trending?time=week`.
- **3D і hero** на сторінках списків не передбачені дошками.

## Decisions

### D1. Trending — один роут `/trending` з `time` у search params

`/trending?time=week&type=person&page=2`. За замовчуванням `time=day`, `type=all`.

Чому не `/trending/$time` з master plan (O9):
- на дошці період — така сама група фільтрів, як тип, поруч із нею й тим самим компонентом. Search param дає одну механіку для обох груп: `SearchParamTabs` + `validateSearch`;
- `/trending` без параметрів одразу має вміст. З `$time` адреса `/trending` стала б 404 або потребувала б редиректу;
- крихти «Home / Trending» не мають рівня періоду.

Альтернативи:
- `$time` path param — відкинуто з причин вище;
- два роути `/trending/day` і `/trending/week` — це якраз дубль старого проекту (O9).

Master plan оновлюється при архіві: O9 «`/trending/$time`» → «`/trending?time`».

### D2. Схеми search: `.default()` у схемі + `stripSearchParams` для посилань

```ts
// src/routes/movies/index.tsx (👤)
const moviesSearch = z.object({
    type: z.enum(MOVIE_LIST_TYPES).default('now_playing'),
    page: page.default(1)
});
// …
validateSearch: moviesSearch,
search: { middlewares: [ stripSearchParams({ type: 'now_playing', page: 1 }) ] },
```

- `MOVIE_LIST_TYPES`, `TV_LIST_TYPES`, `TRENDING_TYPES`, `TRENDING_TIMES` виносяться з інлайн-`z.enum` у `src/tmdb/lists.ts` експортованими константами. Схема входу server fn і схема search беруть той самий перелік і не можуть розійтися.
- `page` — та сама схема з `src/tmdb/input.ts` (ціле 1…`MAX_PAGE`). `?page=abc` приходить рядком і валідацію не проходить; `?page=2` роутер розбирає як число.
- Невідомі ключі zod-об'єкт викидає: `/people?type=popular` = `/people`.
- Компонент і `loader` бачать завжди визначені `type` і `page`, без `?? DEFAULT` у кожному місці.
- `stripSearchParams` прибирає значення за замовчуванням з **кожного** посилання на роут: з `SearchParamTabs`, `Pagination` і будь-якого майбутнього `<Link to="/movies" search={…}>`. Одна адреса page 1 і одна адреса списку за замовчуванням виходять без ручного `undefined` у кожному місці.

Альтернативи:
- `.optional()` + `?? DEFAULT` у споживачах — значення за замовчуванням розповзаються по коду;
- `.catch(DEFAULT)` — тихо показує інший список на `?type=550`, а це і є баг 1.1.

### D3. Невалідний search → 404 через `onError`

```ts
onError: (error) => {
    if (error instanceof SearchParamError) {
        throw notFound();
    }
}
```

- Інші помилки (`loader`, TMDB) `onError` пропускає без змін: їх показує сторінка помилки.
- Кинути `notFound()` з самої `validateSearch` не вийде: роутер загорне його в `SearchParamError` (Context). Це перший «граблі»-момент 👤-задачі, червоний тест його ловить.
- Сторінку «не знайдено» малює кореневий `notFoundComponent` (`notFoundMode: 'fuzzy'`), статус 404 ставить Start, як для `/e2e-missing`.
- Після 👤-задачі 🤖 виносить обробник у `src/lib/listSearch.ts` (`notFoundOnInvalidSearch`) для чотирьох роутів.

Альтернатива: лояльна `validateSearch` (`z.string()`) і перевірка в `beforeLoad` / `loader`. Відкинуто: типи search стають `string`, перелік дублюється, а `loader` вчиться ще й валідації.

### D4. `loaderDeps` — рівно те, що читає `loader`

```ts
loaderDeps: ({ search }) => ({ type: search.type, page: search.page }),
loader: ({ context, deps }) => context.queryClient.ensureQueryData(
    mediaListQueryOptions({ media: 'movie', ...deps, locale: getLocale() })
)
```

- Без `loaderDeps` перехід `?type=popular` → `?type=top_rated` не перезапускає `loader` (match той самий), а компонент з `useSuspenseQuery` сам піде по дані вже під час рендеру.
- Мови в deps немає: вона змінюється лише разом із документом, а в ключі Query вже є (як `popularMovies()` у `index.tsx`).
- Компонент: `Route.useLoaderDeps()` → ті самі опції → `useSuspenseQuery`. Один запис кешу; запит робить `loader`, а не компонент.
- Повернення на вже бачений список: `ensureQueryData` бере свіжий запис (1 год) без запиту. Це сценарій «Revisit uses the cache».

### D5. Заголовок документа — `head` з `match.search` і `listTitle()`

- `head: ({ match }) => ({ meta: seo({ title, description }) })`, де `title = listTitle(m.nav_movies(), [ filterLabel ], match.search.page)`.
- `listTitle(section, filters, page)` у `src/lib/listTitle.ts` — чиста функція з тестом: `«Movies: Top rated, page 2»`. Порожній `filters` дає `«People, page 3»`. Номер сторінки — новий ключ `label_page` («page {page}» / «сторінка {page}»).
- Trending завжди називає обидва фільтри: «Trending: Today, All», «Trending: This week, People».
- Опис — той самий текст, що й підзаголовок (бере з конфігу розділу, D6).
- `getLocale()` і `m.*()` — у момент виклику `head`, ніколи на рівні модуля.

Альтернатива: `loader` повертає заголовок у `loaderData`. Відкинуто: `loader` повертає дані списку для кешу, а підписи — справа вигляду, і `head` їх уже має з `match.search`.

### D6. Movie і TV — один конфіг і один вигляд, роути окремі

- `src/components/lists/mediaLists.ts` — `MEDIA_LISTS[media]`: для кожного типу підпис фільтра й підзаголовок (функції `m.*`, не рядки), h1, доступне ім'я групи, тип за замовчуванням.
- `src/components/lists/MediaListPage.tsx` — `PageHeading` + `SearchParamTabs` + `CardGrid` з `MediaCard` + `Pagination` за пропсами `media`, `type`, `page`, `data`.
- Роути `movies/index.tsx` і `tv-shows/index.tsx` лишаються окремими файлами (файловий роутинг), по ~30 рядків: схема, `onError`, `loaderDeps`, `loader`, `head`, компонент-обгортка.
- Генеричної фабрики опцій роуту немає. Вона ламає виведення типів `createFileRoute` (search, deps, `Link to`), а виграш — два десятки рядків. Дубль — лише «дріт» роуту, а вигляд і тексти спільні.

`src/components/lists/ListLayout.tsx` — каркас для всіх чотирьох сторінок: контейнер, `PageHeading`, слот фільтрів (з відступом 20), слот сітки (20 від фільтрів або заголовка), пагінація. People і Trending беруть його напряму.

`FIRST_ROW = 5` переїжджає з `routes/index.tsx` у `src/components/cards/grid.ts`: перший ряд — `priority`.

### D7. `SearchParamTabs` — посилання, а не кнопки

```tsx
<SearchParamTabs
    label={ m.a11y_movie_lists() }
    param="type"
    value={ type }
    options={ MEDIA_LISTS.movie.types.map(t => ({ value: t, label: … })) }
/>
```

- Кожен пункт — `<Link to="." search={ prev => ({ ...prev, [param]: value, page: undefined }) }>`. Значення за замовчуванням прибирає `stripSearchParams` роуту (D2), тож компонент не знає дефолтів.
- Поточний пункт визначається порівнянням `value` з пропом, а не активністю `<Link>`. Активність роутера не відрізнить `/movies` від `/movies?type=now_playing`, а часткове порівняння search робить поточним кілька пунктів. Компонент сам ставить `aria-current="page"` поточному пункту й вимикає автоматичну позначку `<Link>`.
- Дошка малює `<button aria-pressed>`. Посилання ж працюють без JS, мають справжню адресу (відкрити в новій вкладці, Back/Forward) і збігаються з `Pagination` (відхилення 1).
- Одна розмітка, вигляд перемикає CSS: база — mobile-чип, `md:` — сегмент. Обгортка групи на mobile — рядок з прокруткою й маскою на всю ширину (`-mx-5 px-5`), на `md` — «пігулка» `inline-flex flex-wrap`.
- Скрол після перемикання — стандартна поведінка роутера (нагору): фільтри біля верху сторінки.

### D8. Trending: дві групи, `MultiCard`, спільний кеш з головною

- Дві `SearchParamTabs` (`time`, `type`). Підписи типу — `filter_all`, `nav_movies`, `nav_tv_shows`, `nav_people`. Нові ключі — лише `filter_today` / `filter_this_week`.
- `trendingQueryOptions({ type, time, page, locale })` — той самий вхід, що візьме головна (зміна 6) для `all` / `day` / 1. Ключ однаковий (O6), тож запис кешу один.
- Сітка — `MultiCard`, ключ `card.key` (`movie-550`, `tv-550`, `person-…`) — баг 3.1.

### D9. Фікстури й тестова стратегія

- Нові записи `scripts/record-tmdb-fixtures.ts`: `movie/now_playing`, `trending/all/week`, `trending/person/day`, обидві мови, `page: 1`. Їх перевіряє `fixtures.test.ts`.
- «Сторінка за межами» (`ensurePageInRange`) — Vitest: MSW-обробник з порожніми `results` для `page=400` перед стандартним. Наскрізний шлях `notFound()` з server fn → сторінка 404 уже перевірено e2e `/e2e-missing` (зміна 4).
- «Невалідний search → 404» — і Vitest (опції роуту Movies), і Playwright (статус 404 на SSR і при клієнтському переході).
- Змішані тренди з однаковими id — RTL на зміненій фікстурі: копія `trending-all-day` з однаковим id у фільму й серіалу.
- Червоні тести для 👤-задачі — `src/routes/movies/index.test.ts` (опції роуту як чисті функції: `validateSearch`, `onError`, `loaderDeps`, `loader` з підробленим `queryClient`, `head`) і movies-частина `tests/e2e/lists.spec.ts`.

## Відхилення від дошок

1. **Фільтри — посилання з `aria-current`, а не `<button aria-pressed>`.** Стан фільтра — адреса: без JS, Back/Forward, нова вкладка (D7, spec «Filter tabs»).
2. **Кольори неактивного сегмента (`#b4b4c0`) і чипа (`#c8c8d2`) — `text-text/75`, нових токенів немає.** Різниця з дошкою — кілька відсотків яскравості, контраст на `panel` / `bg` понад 7:1. Обидва кольори трапляються лише тут, і токен заради одного компонента розмиває палітру.
3. **Доступні імена груп перекладені:** «Movie lists» / «Списки фільмів», «Period» / «Період», «Type» / «Тип». Дошка має лише англійські `aria-label`.

## Risks / Trade-offs

- [Наступна версія роутера перестане викликати `onError` для помилок `validateSearch` або почне сама перетворювати їх на 404] → поведінку фіксують e2e-тест статусу 404 і unit-тест `onError`. При оновленні роутера впаде тест, а не тихо зміниться сторінка.
- [`stripSearchParams` прибирає значення за замовчуванням лише з побудованих посилань, а явні `?type=now_playing` / `?page=1` лишаються другою адресою того самого вмісту] → свідомо (Non-Goals): сайт не індексується, застосунок таких адрес не створює. CDN кешує їх окремо, і це дешево.
- [Генеричної фабрики роутів немає: два роути медіа-списку мають ~20 рядків схожого «дроту»] → компроміс заради точних типів `Link`/`search`. Усе, що може розійтися (тексти, типи, вигляд), — в одному конфігу.
- [Мок e2e не вміє «сторінки за межами»] → покриває Vitest (D9). Розширювати мок заради одного сценарію не варто.
- [👤-задача блокує TV / People / Trending: 🤖 повторює патерн Movies лише після рев'ю] → спільні частини (`SearchParamTabs`, `ListLayout`, `MEDIA_LISTS`, `listTitle`, фікстури, повідомлення) 🤖 робить до 👤-задачі, тож вона зводиться до опцій роуту.

## Migration Plan

Заглушки трьох роутів замінюються сторінками, `/trending` додається. Старі адреси `…/page/N` не підтримуються (сайт не індексується, config «Навмисні рішення»). Відкат — revert коміту зміни.

## Що тут вчити

- **Search params як стан роуту.** `validateSearch` зі Standard Schema (zod 4 без адаптера). Вхідний тип схеми — для `<Link search>`, вихідний — для `useSearch`. `.default()` проти `.optional()` проти `.catch()`: що бачить компонент і що потрапляє в адресу.
  - Документація: Router → Guide → «Search Params» (Validating, Zod), «Search Params» → «Search middlewares» (`stripSearchParams`).
- **Помилки валідації → 404.** `SearchParamError`, `onError` роуту, чому `notFound()` з `validateSearch` не працює. Router → Guide → «Not Found Errors».
  - У коді: `node_modules/@tanstack/router-core/dist/esm/router.js` (catch навколо `validateSearch` у `matchRoutes`) і `load-server.js` / `load-client.js` (`normalizeError` → `route.options.onError`).
- **`loaderDeps` і ідентичність match.** Чому без deps `loader` не перезапускається на зміну search і чому в deps лише те, що читає `loader`. Router → Guide → «Data Loading» → «Using Search Params in Loaders».
- **Router + Query.** `loader` → `ensureQueryData`, компонент → `useSuspenseQuery` з тими самими опціями; `staleTime` Query проти `staleTime` роутера. Router → «External Data Loading», Query → «Prefetching & Router Integration».
- **`head()` з `match`.** Ізоморфний `head`, `match.search`, чому `getLocale()` лише в момент виклику. Router → Guide → «Document Head Management».
- **`<Link to=".">` з функцією `search`** і власний `aria-current` замість `activeOptions`, коли «поточний» не збігається з «та сама адреса». Router → Guide → «Navigation» → «Search Param Links».
- **Типобезпека файлових роутів.** Чому генерична фабрика опцій `createFileRoute` губить типи і де межа між «дротом» роуту й спільним виглядом. Router → «Type Safety» → «Route options».
