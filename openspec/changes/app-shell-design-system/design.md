## Context

Мотивація — `proposal.md`. Вимоги — `specs/app-shell/spec.md`, `specs/ui-kit/spec.md`, `specs/i18n/spec.md`.

**Стан після `i18n-routing`:**
- `__root.tsx`:
  - `shellComponent` рендерить `<html lang>`, `<head>`, `<body>{children}</body>`;
  - `notFoundComponent` і `errorComponent` немає: 404 — дефолтний текст роутера, помилка — дефолтний `ErrorComponent`.
- `src/routes/index.tsx` — заглушка: перемикач мови, h1, список з 5 назв популярних фільмів (`data-testid="popular-movies"`, на нього спирається e2e).
- `src/routes/e2e-titled.tsx` — тестовий роут із `<Link to="/">`.
- `src/router.tsx` — `defaultPreload: 'intent'`, `scrollRestoration: true`, повтор запиту в браузері — один раз, крім `notFound`.
- `@theme` має кольори, шрифти, шкали `text-10…120`, `rounded-8/12/16`, брейкпоінти. Тіней, анімацій і `text-104/168` (404) немає.
- Сторінкових компонентів немає, `src/components/` — лише `LocaleSwitcher`.

**Роутер 1.171** (перевірено в `node_modules`):
- `shellComponent` кореня обгортає весь вміст кореневого матчу, разом із межами помилки й «не знайдено» (`Match.js`). Він рендериться всередині контексту роутера, тож хуки роутера в ньому працюють.
- `errorComponent` на сервері отримує `reset: undefined`.
- `<Link>` сам ставить `aria-current="page"` і `data-status="active"` активному посиланню. `activeOptions`: `exact`, `includeSearch`, `includeHash`.
- `defaultPendingMs` (1000) і `defaultPendingMinMs` (500) — опції роутера.
- `notFound()`, кинутий у server fn, клієнтський fetcher кидає далі як `notFound` (`serverFnFetcher.js`). Тому loader з `ensureQueryData` отримує сигнал «не знайдено», а не помилку.

**Канвас «Filmoteka Redesign» `1797240528-36ba`** (2026-12-14). Звірено з:
- журналом (`canvas.json`, нотатки `handoff`, `handoff2`);
- дошками UI kit (`Cards`), `Movies`, `MobileMovies`, `People`, `Trending`, `Main`, `Mobile`, `NotFound`, `MobileNotFound`, `Error`, `MobileError`, `Loading`, `MobileLoading`, `Detail`, `MobileDetail`, `Person`.

Що звідти береться:
- **Хедер.** 60, `rgba(11,11,15,.55)` + blur 16, нижня лінія `.06`. Контейнер 1320 (border-box, падінги 20), лого 40×40 р8 + «Filmoteka» 24/700, лого → меню 32. Меню: посилання h40, 16/600, pad 0/12, радіус 999; поточне — білий текст і фон `.08`. Справа пошук і мова 40×40 р12, рамка `.1`, фон `.08`.
- **Mobile.** Хедер 60: лого, пошук (`margin-left: auto`), мова; меню немає. Таб-бар — `position: fixed` знизу:
  - фон `rgba(17,17,23,.92)` + blur 20, верхня рамка `.08`, pad 12/20;
  - пункти Home / Movies / TV / People: іконка 22 + підпис 12/700, сірий;
  - поточний — білий текст, іконка кольору лампи.
- **Футер.** Верхня лінія `.06`, контейнер 1280, pad 20, 14/1.5, `muted`; лого зліва, атрибуція справа. На mobile — стовпчик: [лого · «нагору»] і атрибуція, `padding-bottom` 97 (таб-бар 77).
- **«Нагору».** Кругла 40, фон `.08`, рамка `.1`, blur 12. Desktop — плаваюча праворуч, 20 від краю; mobile — у футері.
- **Сітка.** Desktop `repeat(auto-fill, minmax(200px, 1fr))`, gap 36/24; mobile 3 колонки, gap 16/8. Сітка → пагінація 32 / 20.
- **Медіа-картка.**
  - Постер 2:3, р12, фон `#16161d`, тінь.
  - Бейдж рейтингу top/left 8: h20, 12/700, pad 0/8, gap 2, зірка 12 біла, фон `rgba(11,11,15,.74)` + blur 8. На mobile — top/left 4, h16, 10, зірка 10.
  - 18+ — праворуч, фон `#d6383e`.
  - Назва 16/700, 2 рядки (mobile 12). Мета 12/500 `muted`.
  - Без постера: градієнт `#1d1d26 → #121218`, рамка `.06`, іконка 34 і назва 16/700 (mobile 14).
  - Hover: `rotateY(-7deg) rotateX(4deg)`, відблиск, рамка лампи 2.
  - Focus: обводка 2 з відступом 4.
- **Картка людини в сітці** — та сама картка з фото 2:3 і «Person · Acting». **Плитка людини** (`.pc`):
  - фото 3:4, р16; ширина 150 desktop / 108 mobile (ряди Home — 128);
  - hover — `outline` 2 лампою всередину;
  - без фото — ініціали 32/700 на градієнті.
- **Пагінація.** Кнопки 40 р12, 14/700; поточна — лампа з темним текстом; неактивна стрілка `#5a5a68`. Desktop `‹ 1 2 3 4 5 … 65 ›`, mobile `‹ 1 2 3 … 65 ›`.
- **404.**
  - Декор: SVG-плівка, що біжить, і 5 постерів у `drift`, у контейнері 1280.
  - Колонка 640 по центру, відступ зверху 128 (mobile 152).
  - Бейдж ERROR лампою h24/14 (mobile h20/12) → 20 → h1 «404» 168 (mobile 104) → 20 → тексти 24/700 і 16 `muted` (mobile 20 / 14) → 20 → primary «Back to home page» (mobile — на всю ширину).
- **Error.** Той самий каркас. h1 «Something went wrong» 72 (mobile 44), primary «Try again» з іконкою + ghost «Back to home page». `role="alert"` на бейджі й заголовку. Mobile — кнопки стовпчиком на всю ширину.
- **Loading.**
  - Прогрес-лінія 3 лампою під хедером, зі світінням.
  - `role="status"`: бобіна 120 (mobile 92) + 3 постери в `fly` → «Loading…» 16/700.
  - 80 нижче — скелетон 1280: заголовок 240×32 + 5 карток.
- **Стани (журнал).** Hover: primary `brightness(1.12)`, ghost та іконки `.16`, pressed `.22`. Focus — біла обводка 2 (+2). Disabled `.4`. `transition .15s`. Під `prefers-reduced-motion` — без анімацій.
- **Поточний пункт.** На `Detail` поточний Movies, на `Person` — People: розділ поточний і на вкладених сторінках. На 404, Error і Loading таб-бар без активної вкладки (журнал, «Звірка 29.11»).

## Goals / Non-Goals

**Goals:**
- Сторінки 5–11 складаються з готових частин:
  - shell, `PageHeading`, `CardGrid`, `MediaCard`, `PersonCard`, `PersonTile`, `MultiCard`, `Pagination`;
  - кнопки, бейджі, `TmdbImage`.
- Власних варіантів цих частин сторінки не пишуть.
- 404, помилка й завантаження поводяться за spec для будь-якого майбутнього роуту без додаткового коду в ньому.
- Кожен сценарій spec має тест:
  - Vitest — чисті функції й RTL компонентів;
  - Playwright — shell, стани, навігація, обидві мови, desktop і mobile.

**Non-Goals:**
- **Фільтри (сегменти desktop, чипи mobile).** Їхній стан — search params зі `validateSearch`, а це 👤 у зміні 5. Там і `SearchParamTabs` (O9).
- **Каруселі й ряди зі стрілками** (Home, Cast, Trending) — зміна 6. `PersonTile` тут — лише сама картка.
- **Решта карток** — у змінах сторінок, де їх уперше показують:
  - епізод, сезон, компанія, відео, відгук, рядок crew — 7 і 9;
  - рядок результату пошуку — 11.
- **Read more, таби секцій, плитки статистики, соцмережі** — 7.
- **Поле пошуку, Adult-свіч, попап пошуку** — 11. Кнопка пошуку в хедері тут — посилання на `/search`. Зміна 11 перетворить її на кнопку `<dialog>`, лишивши посилання fallback'ом без JS.
- **3D.** Плівка 404 і бобіна — CSS. `3d-404-lost-reel` і `3d-reel-loader` замінять їх, а CSS-версії лишаться fallback'ом.
- **`<title>` сторінок 404 і помилки.** Лишається кореневий «Filmoteka»: сайт не індексується, а `head()` на межах помилки — окрема морока без користі.

## Decisions

### D1. Shell — у `shellComponent`, а не в `component` кореня

```
RootDocument (shellComponent)
  <html lang><head/><body>
    <div id="top" tabIndex={-1}/>        ← ціль «нагору» і skip
    <Header/>  <ProgressBar/>
    <main>{children}</main>              ← сторінка / 404 / помилка / завантаження
    <Footer/>  <TabBar/>  <ScrollToTop/>
    <Scripts/>
```

Чому:
- Shell рендериться й тоді, коли корінь сам у стані помилки чи «не знайдено». Сторінки станів отримують хедер і футер без повторення розмітки, як вимагає журнал.
- `errorComponent` кореня замінює `component` кореня. Якби shell жив у `component`, на помилці кореня хедера не було б.
- `notFoundComponent` кореня (невідома адреса) і `defaultNotFoundComponent` / `defaultErrorComponent` (роути-нащадки) рендеряться всередині `<main>`.

Альтернатива: layout у `component` кореня з `<Outlet/>` плюс окремо хедер і футер у кожній сторінці стану. Відкинута: дубль і розходження.

Ризик: хук у хедері, що падає, валить весь документ — shell не має межі помилки над собою. Тому shell не ходить по дані й не має логіки, що може кинути. Мова — `getLocale()`, активність — `<Link>`.

### D2. Роути, шляхи й заглушки

| Розділ | Шлях | Заглушка тут | Наповнює |
|---|---|---|---|
| Movies | `/movies`, `/movies/$id` | `PageHeading` | 5, 7 |
| TV Shows | `/tv-shows`, `/tv-shows/$id` | `PageHeading` | 5, 7 |
| People | `/people`, `/people/$id` | `PageHeading` | 5, 10 |
| Search | `/search` | `PageHeading` | 11 |

- **Шляхи.** `/people`, а не старий `/persons`: так звуть розділ дошки, а старі адреси не зберігаємо (config, «Навмисні рішення»). `/tv-shows` і `/movies` — як у старому.
- **Навіщо заглушки.** `<Link to>` типізований деревом роутів. Меню, таб-бар і картки не скомпілюються з посиланням на роут, якого немає.
- **Що в заглушці.** Лише `component` з `PageHeading` (крихти, h1, опис з `m.*`). Детальні — з `#id` у крихтах. Жодного `loader`, `validateSearch`, `head`: це 👤-матеріал змін 5, 7, 10. Користувач дописуватиме роут поверх заглушки, а не переписуватиме чужий.

Альтернатива: шляхи рядками з `as` у навігації. Відкинута — це ламає типобезпеку саме там, де вона найкорисніша.

### D3. Навігація: один список, активність від `<Link>`

`src/components/shell/navItems.ts` — `[{ to, label, shortLabel, icon }]` для Movies / TV Shows / People. Таб-бар додає Home першим.

- **Пункт:** `<Link to={ item.to } activeOptions={ { includeSearch: false } }>`.
  - `to` без `search`, тож пункт завжди веде на розділ без фільтрів (баг 1.4).
  - Активність рахує роутер за внутрішнім шляхом, без мовного префікса (`rewrite.input`). Тому правило однакове для `/movies` і `/uk/movies` — у старому воно залежало від локалі.
  - `exact` за замовчуванням `false`, тож `/movies/550` теж активний (дошки `Detail`, `Person`).
  - Home — `exact: true`.
- **Стиль активного** — через `data-[status=active]:` у класах, без умовного JS.
- **404** нічого не потребує: невідомій адресі не відповідає жоден пункт.
- **На сторінці помилки** пункт розділу лишається поточним: адреса та сама, а `<Link>` ставить `aria-current` безумовно, після `activeProps` (`applyLinkState` у `link.js`). Обхід — власні посилання замість `<Link>` на час помилки — не вартий складності (Відхилення, 5).

Альтернатива: власне порівняння `pathname` (як у старому `isCurrentLink`). Відкинута — саме воно дало баг 1.4.

### D4. Прогрес — стан роутера, без таймерів

`ProgressBar` — `useRouterState({ select: state => state.status === 'pending' })`. Поки `true`, рендериться лінія 3 px під хедером: `absolute`, лампа, `box-shadow` світіння, `aria-hidden`.

- **Анімація** — CSS `--animate-progress` (ширина 12 % → 78 %, `ease-out`) з `animation-delay: 150ms` і `opacity: 0` до старту. Миттєві переходи (prefetch за `intent`, дані в кеші) лінію не блимають, і жодного `setTimeout` у React.
- **Завершення** — лінія просто зникає.
- **`motion-reduce:`** — без анімації: статична лінія 100 % ширини з тією самою затримкою.

Альтернатива: NProgress-подібний компонент зі стартом і фінішем на подіях роутера (`onBeforeNavigate` / `onResolved`), як старий `NavigationProgress`. Відкинута (O14): подвійне джерело правди про стан переходу.

### D5. Сторінки станів

- **Завантаження** — `defaultPendingComponent: PendingPage` у `createRouter`. `defaultPendingMs` / `defaultPendingMinMs` лишаються 1000 / 500: «понад секунду» в spec — саме це.
  - `PendingPage`: `role="status"` з бобіною і `m.status_loading()`, під ним `CardGridSkeleton count={ 5 }` з заголовком-скелетоном.
  - SSR не показує pending: сервер чекає `loader`'и.
- **«Не знайдено»:**
  - `notFoundComponent: NotFoundPage` у корені — невідома адреса (`notFoundMode: 'fuzzy'` за замовчуванням віддає її найближчому роуту з компонентом, тобто кореню);
  - `defaultNotFoundComponent: NotFoundPage` у роутері — `notFound()` з `loader`'а роуту-нащадка.
  - Статус 404 Start ставить сам (e2e `/de` → 404 уже є).
- **Помилка** — `errorComponent: ErrorPage` у корені й `defaultErrorComponent: ErrorPage` у роутері.
  - **«Try again»** (баг 4.2) — патерн з документації TanStack Router для Query:

    ```tsx
    const router = useRouter();
    const queryErrorResetBoundary = useQueryErrorResetBoundary();

    useEffect(() => {
        queryErrorResetBoundary.reset();
    }, [ queryErrorResetBoundary ]);

    onClick={ () => {
        void router.invalidate();
    } }
    ```

    `invalidate()` перезапускає `loader`'и. `ensureQueryData` для запиту без даних (помилка) робить новий запит, а скидання межі Query дає `useSuspenseQuery` в компоненті повторити запит, а не кинути ту саму помилку.
  - **Старий `reset()` сам по собі** лише перемальовував сторінку з тією самою помилкою в кеші — саме тому старе «Try again» не працювало.
  - Помилку пишемо в `console.error` в `useEffect`. Користувачу — лише тексти з `m.*` (spec: без технічних подробиць).
- **Клієнтський 404** (баг 4.3) окремого коду не потребує — Start і роутер уже розрізняють `notFound`. Потрібен лише тест: `src/routes/e2e-missing.tsx` (за зразком `e2e-titled`).
  - Його `loader` — `ensureQueryData(mediaDetailsQueryOptions({ media: 'movie', id: 999999999, locale }))`. Мок TMDB на невідомий шлях віддає 404 → `fetchTmdb` → `notFound()`.
  - На `e2e-titled` додається посилання на нього.
  - `shouldRetry` уже не повторює `notFound`.
- **Декор 404 і помилки** — спільний `ReelBackdrop`: SVG-плівка з `stroke-dashoffset`-анімацією і 5 рамок постерів у `drift`, `aria-hidden`, контейнер 1280. Відхилення від дошки — рамки без зображень (Відхилення, 2).

### D6. `TmdbImage` і ширини за типом (баг 8.1, O11, O13)

`src/lib/tmdbImage.ts` — чисті функції без React:

```ts
const BASE = 'https://image.tmdb.org/t/p';

// Ширина — для дескриптора `w` у srcset; size — сегмент адреси TMDB.
const SIZES = {
    poster:   [ 92, 154, 185, 342, 500, 780 ].map(w => ({ size: `w${ w }`, width: w })),
    backdrop: [ 300, 780, 1280 ].map(...),
    profile:  [ { size: 'w45', width: 45 }, { size: 'w185', width: 185 }, { size: 'h632', width: 421 } ],
    logo:     [ 45, 92, 154, 185, 300, 500 ].map(...),
    still:    [ 92, 185, 300 ].map(...)
} as const;

tmdbSrcSet(kind, path)               // "…/w92/x.jpg 92w, …/w154/x.jpg 154w, …"
tmdbSrc(kind, path)                  // запасний src — середній розмір набору
tmdbPreloadLink({ kind, path, sizes }) // { rel: 'preload', as: 'image', imageSrcSet, imageSizes, fetchPriority: 'high' } для head().links
```

- **Ширини** — з `/configuration` TMDB. `original` не входить у жоден набір. Найбільший бекдроп — `w1280`, тож 1–3 MB `original` під затемненням 85 % більше не вантажиться.
- **`h632`** у профілів — за висотою. Для `srcset` переводимо в ширину 2:3 (421).
- **Компонент `TmdbImage`** (`src/components/ui/TmdbImage.tsx`), пропси `{ kind, path, alt, sizes, priority?, className? }`:
  - `<img src srcSet sizes alt width height decoding="async">`;
  - `width` / `height` — пропорції типу (постер 2:3, бекдроп і кадр 16:9, профіль 2:3, лого 1:1), щоб браузер зарезервував місце ще до CSS;
  - `priority` → `loading="eager" fetchPriority="high"`, інакше `loading="lazy"`;
  - бекдроп без `priority` → `fetchPriority="low"`.
- **Без `path`** — `null`: заглушку малює картка (у кожної своя).
- **Плейсхолдер** — фон обгортки картки (`bg-panel`), а не data-URI в `style` (O13). Стану «завантажено» в React немає.
- **`sizes`** — константи в `src/lib/imageSizes.ts` з `breakpoints.ts`, наприклад `CARD_GRID_SIZES = '(min-width: 1320px) 232px, (min-width: 768px) 25vw, 33vw'`. Числа звіряє тест.

Альтернатива: компонент з `@unpic/react` або власний «loader» як у Next. Відкинута: TMDB уже віддає всі розміри, нам потрібен лише правильний `srcset`.

### D7. Картки

`src/components/cards/`:
- **`MediaCard`** `{ card: MediaCard, sizes, priority? }`:
  - `<Link to="/movies/$id" | "/tv-shows/$id" params>`, `group` для hover;
  - постер у `figure`-обгортці `aspect-[2/3] rounded-12 bg-panel`, `TmdbImage kind="poster" alt=""`;
  - `ImageBadge` рейтингу (`formatScore`) з `sr-only` `m.a11y_rating()`; `ImageBadge tone="adult"` «18+»;
  - назва `line-clamp-2`, мета `m.media_movie()` / `m.media_tv()` + ` · ` + `formatYear(date)`, без року при `null`.
- **`PersonCard`** `{ card: PersonCard, sizes }` — той самий каркас, фото 2:3 (`kind="profile"`), мета `m.media_person()` · `departmentLabel(department)` з `tmdbLabels.ts`. Без фото — `Initials`.
- **`PersonTile`** `{ person: { id, name, profilePath }, subtitle, sizes }` — фото 3:4 р16, hover `outline` лампою всередину, ширину задає ряд (зміна 6).
- **`MultiCard`** `{ card: Card }` — `switch (card.media)`. Єдине місце, де розрізняється `media_type` у змішаних списках (O9).
- **`CardGrid`** — `<ul>` з сіткою (D11, токени) і `<li>` на картку. **`CardGridSkeleton`** `{ count }` — ті самі розміри, `aria-hidden`.

Доступне ім'я картки = текст посилання: назва + мета + «Rating 8.0». Тому `alt=""` у постера (Відхилення, 1). `initials(name)` — чиста функція в `src/lib/initials.ts` (перші літери першого й останнього слова, верхній регістр, `Intl.Segmenter` не потрібен) з тестом.

**Нахил на hover** — `motion-safe:group-hover:[transform:…]`:
- кути `-7deg` / `4deg` — токени-утиліти (`@utility poster-lit` в `app.css`), щоб у JSX не було довільних значень;
- відблиск — псевдоелемент тієї ж утиліти;
- рамка лампи — `group-hover:ring-2 ring-lamp`, і з `reduce` теж.

### D8. Примітиви UI kit

`src/components/ui/`:
- **`Button`** (`<button>`) і **`ButtonLink`** (router `<Link>`). Обидва беруть класи з `buttonClasses({ variant, block })` (`button.ts`), варіанти `primary | ghost | line`, `block` — на всю ширину.
  - **`loading`:** `disabled`, `aria-busy="true"`, `Spinner` замість іконки, текст лишається, тож ширина та сама.
  - Чому два компоненти, а не поліморфний `as`: типобезпека `to` / `params` / `search` роутера губиться в поліморфному пропсі. Дві тонкі обгортки над однією функцією класів простіші.
- **`IconButton`** / **`IconLink`** — 40, `shape: 'square' | 'round'`, обов'язковий `label` (`aria-label`).
- **`Badge`** `{ tone: 'accent' | 'neutral' | 'adult', size: 'md' | 'sm' }` — сторінкові бейджі (24/14, 20/12). **`ImageBadge`** — на картинках (20/12, mobile 16/10), темна підкладка з blur.
- **`Breadcrumbs`** `{ items: { label, to? }[] }` — `nav aria-label={ m.a11y_breadcrumb() }`, останній — `<span aria-current="page">`. **`PageHeading`** `{ crumbs, title, description }` — крихти → 20 → h1 72/44 → 12 → опис 16/14.
- **`Skeleton`** (`animate-shimmer`, `motion-reduce:animate-none`), **`Spinner`** (16, `animate-spin`).
- **Іконки** — `src/components/icons/*.tsx`, inline SVG з `currentColor`, `aria-hidden`, розмір пропсом: `Search`, `Star`, `ChevronLeft/Right`, `ArrowUp`, `Retry`, `Home`, `Film`, `Tv`, `People`, `Play` (лого), `NoImage`.
  - Inline, а не `<symbol>`-спрайт: іконок ~12, кожна ~200 байт. Спрайт потребує окремого запиту або вставки в документ, а виграшу при такій кількості немає.
  - Preload-іконок, як у старому, немає (O11).

### D9. Пагінація: чиста функція 🤖 + компонент 👤

**`src/lib/pagination.ts`** — `paginationItems(current, total, slots): (number | 'ellipsis')[]`. `slots` — 7 на desktop, 5 на mobile. Нехай `side = slots - 2`:
- `total <= slots` → усі сторінки;
- початок, `current < side` → `[1 … side, 'ellipsis', total]` (7: `1 2 3 4 5 … 65`; 5: `1 2 3 … 65`);
- кінець, `current > total - side + 1` → `[1, 'ellipsis', total - side + 1 … total]`;
- середина → `[1, 'ellipsis', …сусіди, 'ellipsis', total]`. Сусідів `(slots - 5) / 2` з кожного боку: 7 → ±1, 5 → 0.

Набір з дошки (`1 2 3 4 5 … 65` / `1 2 3 … 65`) — менший за старий (9 номерів на desktop), бо так на дошці.

**`Pagination`** `{ page, totalPages }` — 👤:
- `<nav aria-label={ m.a11y_pagination() }>`, у ньому `<ul>`;
- «Previous page», набір desktop (`hidden md:flex`), набір mobile (`md:hidden`), «Next page»;
- обидва набори в HTML, перемикає CSS: сервер не знає ширини, і гідратація не розходиться (як у старому);
- номер — `<Link to="." search={ prev => ({ ...prev, page: n === 1 ? undefined : n }) }>`. Роутер серіалізує search без `undefined`, тож page 1 — без параметра (баг 1.2), а решта параметрів лишається;
- неактивна стрілка — `<span aria-hidden>` з приглушеною іконкою, не посилання;
- `'ellipsis'` — `<li aria-hidden>`;
- `activeOptions={ { exact: true } }` на посиланнях: за замовчуванням search порівнюється частково, і «1» (`{ type }`) було б поточним на кожній сторінці (знайдено на рев'ю 8.3);
- `totalPages <= 1` → `null`.

### D10. Повідомлення

Нові ключі в обидва файли (en / uk):

| Ключ | en | uk |
|---|---|---|
| `nav_tv` | TV | Телешоу |
| `a11y_main_navigation` | Main | Основна навігація |
| `a11y_breadcrumb` | Breadcrumb | Навігаційний ланцюжок |
| `a11y_search_open` | Search movies, TV shows and people | Пошук фільмів, телешоу та людей |
| `a11y_rating` | Rating | Оцінка |
| `label_error` | ERROR | ПОМИЛКА |
| `label_tmdb_attribution` | Data from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB. | Дані з TMDB. Цей продукт використовує TMDB API, але не схвалений і не сертифікований TMDB. |
| `page_error_title` | Something went wrong | Щось пішло не так |
| `page_error_message` | An unexpected error occurred. | Сталася неочікувана помилка. |
| `page_error_description` | Please try again later or go back to the home page. | Спробуйте пізніше або поверніться на головну сторінку. |

Змінені значення:
- `nav_people` en — «People» (дошки);
- `status_loading` — «Loading…» / «Завантаження…» (дошка; старе uk «Хвилинку» не пасує статусу);
- `page_not_found_description` en — «But don’t worry, you can find plenty of other things on the home page.» (дошка; у старому «dont»).

`status_error_message` (старий текст помилки) більше ніде не вживається. Його видаляємо з обох файлів: мертвих ключів не лишаємо.

### D11. Токени теми

До `@theme` в `app.css`:
- **`--text-104`, `--text-168`** — «404» на mobile і desktop. Додати і в `cn.ts` (`extendTailwindMerge`), тест `cn.test.ts` звіряє;
- **`--shadow-poster`, `--shadow-poster-lit`, `--shadow-lamp`** — тіні постера й світіння прогресу;
- **`--animate-shimmer`, `--animate-reel`, `--animate-progress`, `--animate-drift`, `--animate-film`** з `@keyframes` поруч;
- **`@utility card-grid`** — сітка `auto-fill minmax(200px, 1fr)` від `md`. `grid-cols-[repeat(auto-fill,minmax(200px,1fr))]` у JSX скіл `tailwind-format` (`scan_values`) позначив би як довільне значення.

Глобально в `@layer base`:
- `@media (prefers-reduced-motion: reduce)` вимикає `animation` і `transition` на `*` (як блок `/*states*/` дошок);
- `scroll-padding-top: 60px` під хедер.

Сірі дошки поза палітрою (`#b4b4c0`, `#c8c8d2`, `#8a8a98`, `#e8e8ec`) не стають токенами (Відхилення, 3).

### D12. «Нагору» без слухача скролу (O12)

- `ScrollToTop` (desktop) — `<a href="#top">` з `IntersectionObserver` на `TopSentinel`: невидимий `absolute top-0 h-screen w-px` на початку `body`. Кнопка видима, коли сентинел повністю поза екраном, тобто після першого екрана.
  - Один `useEffect`, жодного стану на кожен піксель скролу (у старому `useWindowScroll` перерендерював на кожен скрол).
  - Без JS посилання `#top` працює саме (кнопка тоді видима завжди — прийнятно).
- **Клік:** `preventDefault`, `window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })` (`reduced` — `matchMedia('(prefers-reduced-motion: reduce)')` у момент кліку) і `#top.focus({ preventScroll: true })`.
- **Mobile** — той самий компонент `variant="inline"` у футері, без спостерігача.

## Відхилення від дошок

1. **`alt` постера порожній** (дошка: `alt="Godzilla Minus Zero poster"`; журнал: «Підписи карток = alt картинки»). Картка — одне посилання, і назва вже є в його тексті. `alt` з назвою зробив би доступне ім'я «Godzilla Minus Zero poster Godzilla Minus Zero Movie · 2026» — це баг 9.3. Візуально нічого не змінюється.
2. **Декор 404, Error і Loading — рамки без зображень** (на дошках — справжні постери). Помилка часто означає «TMDB недоступний», тож декор, що ходить у TMDB, зламався б саме тоді. Статичні постери в `public/` — чужі зображення в репозиторії. Рамки — градієнт `.noimg`, та сама композиція й анімації. Справжні постери принесуть 3D-сцени 17 і 18, де їх можна безпечно взяти з даних сторінки.
3. **Сірі поза палітрою** (`#b4b4c0` у меню й крихтах, `#c8c8d2` у пагінації, `#8a8a98` у таб-барі, `#e8e8ec` у кнопках хедера) зведено до `muted` / `text`. Різниця 5–10 одиниць яскравості. Нові токени заради неї роздули б палітру, яку журнал задає дев'ятьма кольорами.
4. **Без року в мета-рядку** при невідомій даті — дошка такого випадку не має.
5. **Поточний пункт на сторінках помилки й завантаження.** Журнал («Звірка 29.11») каже «таб-бар без активної вкладки на 404/Error/Loading». На 404 так і є. На Error і Loading адреса вже належить розділу, тож пункт поточний (D3). Прибрати його можна лише заміною `<Link>` власними посиланнями на час цих станів — складність без користі для користувача, який і так у цьому розділі.
6. **Скелетон на mobile — 5 карток, а не 6.** На дошці `MobileLoading` два повні ряди по 3, на `Loading` — ряд з 5. Spec «Loading page» каже «5 карток», і e2e це перевіряє, тож на 390 останній ряд — 3 + 2. Шоста картка лише для mobile (`md:hidden`) дала б дошку один в один ціною умовного пункту в спільному скелетоні. Не варте того, поки сторінка завантаження показується лише довше за секунду.
7. **Плаваюча «нагору» на 404, Error і Loading** на дошках видна одразу. У нас вона з'являється, коли верх сторінки пішов за екран (spec «Scroll to top»): на короткій сторінці кнопка, що нікуди не веде, — шум.
8. **Текст тонший, ніж на дошках.** Розміри й вага ті самі (назва картки 16/700, меню 16/600), але `body` має `antialiased` ще з `bootstrap-project`, а дошки рендеряться із субпіксельним згладжуванням. Глобальне згладжування — не предмет цієї зміни.

Звірка 10.1 (14.12.2026; скриншоти Playwright 1440 і 390 проти дошок `Movies`, `MobileMovies`, `NotFound`, `MobileNotFound`, `Error`, `MobileError`, `Loading`, `MobileLoading`). Геометрія shell, крихт, заголовків, сітки, декору й сторінки завантаження збігається. Виправлено перспективу декору 404 і Error на mobile: було 1200, на дошці 900, тепер токен `perspective-midrange` (800). Desktop лишився на `perspective-distant` (1200 проти 1000 на дошці), рамки завантаження — на `perspective-normal` (500 проти 600/500). Токени Tailwind замість точних px — правило `tailwind-format`; на око різниці немає. Решта розбіжностей — пункти 1–8.

## Risks / Trade-offs

- **[Ризик] Заглушки роутів у production.** `/movies` тощо показують лише заголовок до змін 5, 7, 10, 11. → Production тимчасово на `develop` (пам'ять «Netlify deploy») і не індексується. Заглушки чесні: заголовок і крихти правильні, даних просто ще немає.
- **[Ризик] `e2e-missing` і `e2e-titled` у production-збірці.** → Так само, як і зараз з `e2e-titled`. `e2e-missing` віддає 404 — нічого не розкриває.
- **[Ризик] Shell без межі помилки над собою** (D1). Виняток у хедері дасть білу сторінку замість сторінки помилки. → Shell без даних і без коду, що кидає. Смоук e2e на 404 і помилці перевіряє, що хедер є.
- **[Trade-off] Два набори номерів пагінації в HTML** — кілька зайвих посилань у DOM. Зате без розбіжності гідратації й без `matchMedia` на сервері.
- **[Ризик] `animation-delay` прогресу 150 мс** — на дуже повільних пристроях лінія з'явиться пізніше. Прийнятно: її роль — індикація довгого переходу.
- **[Ризик] Нахил постера на hover у Safari** — `perspective` + `rotateY` + `overflow: hidden` + `border-radius` іноді губить обрізання кутів. → `isolation: isolate` / `transform: translateZ(0)` на обгортці. Перевірка в e2e webkit — скриншот hover не робимо, лише видимість рамки.

## Migration Plan

- Заглушка `/` втрачає `LocaleSwitcher` (він у хедері) і список назв: замість нього `CardGrid` з `MediaCard`.
- Тест-ідентифікатор `data-testid="popular-movies"` переходить на `CardGrid`, тож `data.spec.ts` і `i18n.spec.ts` шукають назви там само. Тексти назв ті самі — у картках.
- Відкат — revert коміту: схема даних, i18n і документ не змінюються.

## Що тут вчити

- **Анатомія кореня TanStack Router:** `shellComponent` vs `component`, і де рендеряться `errorComponent`, `notFoundComponent`, `pendingComponent`. Документація — Router → Guide → «Not Found Errors», «Data Loading» (Pending states), Start → «Root route».
  - Дивитися в `node_modules/@tanstack/react-router/dist/esm/Match.js`: як `ShellComponent` обгортає `CatchBoundary` і `CatchNotFound`.
- **`notFound()` наскрізь:** server fn → клієнтський fetcher → `ensureQueryData` → межа «не знайдено». Чому `isNotFound` у `shouldRetry` важливий. Документація — Start → Server Functions → «Errors and redirects».
- **Чому `reset()` мало для «Try again»:** `router.invalidate()` (Router → «Data Mutations» / `invalidate`) і `useQueryErrorResetBoundary` (Query → «Suspense» → Resetting Error Boundaries). Порівняти зі старим `error.tsx`.
- **`<Link>` і активність:** `activeOptions` (`exact`, `includeSearch`), `data-status`, автоматичний `aria-current`. Чому це прибирає баг 1.4 без власного порівняння шляхів. Документація — Router → Guide → «Navigation» → Active & inactive props.
- **Search params як стан** (розминка перед 👤 у зміні 5): `to="."` + `search` функцією від попереднього стану; `undefined` викидає ключ. Документація — Router → «Search Params» → «Writing search params».
- **`useRouterState` з `select`** — підписка на зріз стану без перерендеру на кожну зміну. Порівняти з `useWindowScroll` старого проекту.
- **Адаптивні картинки:** `srcset` з дескрипторами `w` + `sizes`, `loading`, `fetchpriority`, `<link rel="preload" imagesrcset>`. web.dev — «Serve responsive images», «Optimize LCP».
- **`prefers-reduced-motion`** у Tailwind: `motion-safe:` / `motion-reduce:` і глобальне правило в `@layer base`.
- **`IntersectionObserver` замість `scroll`-слухача** — MDN, «Intersection Observer API».
