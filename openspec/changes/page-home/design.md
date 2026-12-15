## Context

Мотивація — `proposal.md`. Вимоги — `specs/home-page/spec.md`, `specs/ui-kit/spec.md`.

**Стан після `page-lists`:**
- `src/routes/index.tsx` — заглушка: h1 «Filmoteka» і `CardGrid` популярних фільмів з `data-testid="popular-movies"`. На цей testid спираються e2e `data`, `i18n`, `shell`, `states`.
- Шар даних готовий (`src/tmdb/lists.ts`):
  - `homeHeroQueryOptions({ locale })` → `HeroItem[]`: `movie/popular` p1, `MovieCard` + `overview` (з en-фолбеком), `backdropPath`, `genres` (назви, жанри кешуються в пам'яті на добу);
  - `trendingQueryOptions({ type, time, page, locale })` → `Page<Card>`; для `type: 'all'` записи змішані, для `person` — `PersonCard`.
  - Усі — клас `list`, `cacheFor('list')`.
- Фікстури обома мовами вже є: `movie-popular`, `genre-movie-list`, `trending-all-day`, `trending-all-week`, `trending-person-day`. В uk-фікстурі popular 5 фільмів без опису — сценарій en-фолбеку покритий даними.
- Картки: `MediaCard` (мета «Movie · 2026» уже є), `PersonTile` (ряд; зараз фото 3:4, r16, ніде не вжитий), `MultiCard`. `PERSON_TILE_SIZES` — 150 / 108.
- Каруселей немає. `IntersectionObserver` уже використовує `ScrollToTop` (спостереження за сентинелом).
- Теми: `text-56`, `text-120`, `rounded-12` є; keyframes `sway` немає. Reduced motion гасить усі анімації й transitions одним правилом у `@layer base`.
- Роутер 1.171: `useHydrated` і `ClientOnly` експортуються з `@tanstack/react-router`.
- `seo()` будує `title` як `X | Filmoteka` або `Filmoteka`, а `og:site_name` — `Filmoteka`. Обидва — рядки в коді, без мови. Повідомлення `page_home_title` (en «Filmoteka», uk «Фільмотека») є, але вживає його лише h1 заглушки головної. `Logo.tsx` — «Filmoteka» навмисно, без перекладу.

**Канвас «Filmoteka Redesign» `1797240528-36ba`** (2026-12-15, та сама версія, що в `page-lists`). Звірено з дошками `Main` (1440), `Mobile` (390), `R3F` (картка «Home · hero — Poster ring»), `Projector` і журналом (`handoff`, `handoff2`).

Що звідти береться:
- **Hero desktop:** висота 486, фон — `radial-gradient(80% 80% at 72% 50%, #1d1810, bg 72%)`. Кільце праворуч по лінії контенту: блок 766×452, `scale(.95)`, `perspective 1200`. 10 постерів 150×225, `rotateY(36°·k) translateZ(360px)`, р12, рамка `.08`. Поточний — `0 0 0 2px lamp` + світіння `0 0 64px -8px lamp/.55`. Решта — `brightness(.45) saturate(.7)`. Обгортка — `sway 6s ease-in-out infinite alternate` (`rotateX(-8°) rotateY(±5°)`). Шари: `.pool` (радіальна пляма лампи), `.beam` (промінь `clip-path`, blur 14), `.motes` (пил), градієнти зліва (`bg → .92 @30% → 0 @62%`) і знизу (`bg → 0 @22%`).
- **Текст hero desktop** (від низу, gap 20): [бейджі h24/14 · мета 14/600] gap 12 → [h1 Fira 120/.9 капсом, max 760 · опис 16/1.6, max 520, `#c8c8d2`] gap 12 → кнопки (primary «More details», ghost «All popular»). Керування — праворуч унизу по лінії контенту: кругла стрілка 40, лічильник 12/700 `7ch` tabular («1» білий, «/ 20» `dim`), стрілка, пауза.
- **Hero mobile:** (числа від верху екрана — хедер на дошці лежить поверх hero; див. «Відхилення» 11) кільце зверху (top 76, h164, `perspective 800`, постери 100×150, `translateZ(210)`), керування по центру на 310, текст з 370: бейджі h20/12, мета 12, h1 56, опис 14, кнопки по половині ширини (журнал «Винятки — Mob Home hero: кнопки 310, текст 370» — це відступи згори). Градієнт знизу `bg → .85 @40% → 0 @62%`.
- **Ряди:** секції через 40, заголовок h2 48 / 32 → 20 → ряд → 32 / 20 → «Show all…» (`btn-line`, по центру; mobile — на всю ширину). Desktop: медіа — 5 видно, gap 24 (`(100% − 96) / 5`); люди — 6 видно, gap 16 (`(100% − 80) / 6`); стрілки — круглі 40 справа від заголовка. Mobile: `mrow` — gap 12, pad 0 20, картки 128, назва 12, стрілок немає.
- **Плитка людини:** на всіх дошках пізніше правило `.pc .ph{aspect-ratio:2/3;border-radius:12px}` перекриває базове 3:4/16. Фактичний дизайн — 2:3, р12, тінь як у постера; hover — `outline 2 lamp` всередину.
- **R3F-картка:** 5 с на кожен постер, текст hero йде за переднім. Стрілки, перетягування, клік. Reduced motion — без автопрокрутки, лише стрілки. Кільце на паузі поза екраном. «The static poster or backdrop renders first (LCP)».

## Goals / Non-Goals

**Goals:**
- Стан hero (поточний фільм, автопрокрутка) — окремий хук з чистим API, який у зміні 13 R3F-сцена прочитає й керуватиме ним, не переписуючи hero.
- CSS-кільце, яке в зміні 13 без змін стане fallback'ом `<ClientOnly>`-сцени.
- `CardRow` — один ряд-карусель для головної й детальних сторінок (7, 10).

**Non-Goals:**
- Взаємодія з кільцем (клік по постеру, перетягування, свайп) — зміна 13. CSS-кільце декоративне.
- Стан hero в адресі (`?movie=3`) — D2.
- Пагінація рядів чи «нескінченна» підвантажка — ряд показує першу сторінку, далі — «Show all».
- Бекдроп у hero: дошка його не показує. `backdropPath` лишається в даних для зміни 13 / детальних сторінок.

## Decisions

### D1. Стан hero — хук `useHeroCarousel` з необмеженою `position`

```ts
useHeroCarousel({ total, canAutoplay }) → {
    position,      // ціле, може бути < 0 і ≥ total
    index,         // mod(position, total) — поточний фільм
    next(), previous(),
    paused, togglePause(),
    lastChange     // 'initial' | 'user' | 'auto'
}
```

- **`position` замість `index`.** Кільце крутиться на `-36° · position`. Якщо зберігати лише `index`, перехід 19 → 0 повернув би кільце на 684° назад. З необмеженою `position` кожен крок — рівно ±36°, а `index` з неї обчислюється.
- **Таймер — `setTimeout` в ефекті з залежністю від `position`.** Будь-яка зміна позиції, ручна чи автоматична, перезапускає відлік 5 с. Так сценарій «Manual step restarts the countdown» виконується сам, без окремого «скинь таймер». Альтернатива `setInterval` + ручне скидання — більше стану, легше помилитися.
- **`canAutoplay` — зовнішня умова** (D4: reduced motion, видимість, фокус). Хук не знає про DOM, тож тестується `renderHook` + фейковими таймерами. `paused` — лише пауза, яку поставив користувач. Ефективна автопрокрутка — `canAutoplay && !paused`.
- **`lastChange`** потрібен для live-області (D5).

Це 👤-задача. 🤖 кладе червоні тести (`useHeroCarousel.test.tsx`): старт з 0, next/previous по колу, 5 с → крок, ручний крок на 4-й секунді відкладає автокрок, пауза, `canAutoplay: false`, `lastChange`.

**Альтернативи:** `useReducer` з діями — можливий спосіб реалізації того самого API, вибір за користувачем. Стан у Zustand / контексті — зайве: стан живе в одному компоненті, а R3F-сцену в зміні 13 hero рендерить як дочірню.

### D2. Поточний фільм — не в адресі

Поточний фільм — локальний стан хука, не search param: він змінюється сам кожні 5 с, і повертатися до нього кнопкою «Назад» чи ділитися посиланням немає сенсу.

### D3. CSS-кільце: 10 слотів над 20 фільмами

`ringSlots(position, total, slots = 10)` — чиста функція (🤖, з тестами). Для кожного слота `k` (кут `36°·k`) вона повертає фільм, найближчий до `position` серед тих, що потрапляють у цей слот, — вікно `[position − 4, position + 5]`. Передній слот — завжди поточний фільм. Слот, що міняє фільм, у момент зміни стоїть позаду кільця, тож заміну не видно. Якщо фільмів менше за 10, слотів стільки, скільки фільмів.

Розмітка (`src/components/home/PosterRing.tsx`):
- зовнішній блок — `aria-hidden`, `pointer-events-none`, `perspective`;
- обгортка `animate-sway` (нові keyframes у `@theme`);
- кільце: `rotateY(-36deg · position)`, `transition: transform .8s`;
- слоти — `rotateY(36deg · k) translateZ(r)`;
- постер — `TmdbImage kind="poster"`, `alt=""`, `sizes` 150 / 100 px;
- поточний — рамка й світіння лампи, решта — `brightness-45 saturate-70`.

Під `prefers-reduced-motion` глобальне правило гасить і `sway`, і `transition`: кільце стає на місце без анімації.

Радіус, розмір і перспектива залежать від брейкпоінта, тож вони — CSS-змінні з `md:` у `cn([…])`, а не обчислення в JS.

**Картинки:** 10 × `w154`/`w185` (на 2× — `w342`) ≈ 150–250 KB. `priority` (eager + `fetchpriority=high`) — лише у фільму №1, який спереду при SSR. Решта — `loading="lazy"`, `fetchpriority="low"`. LCP на desktop і mobile — h1 (текст 100 / 56), а не постер 150×225, тож `<link rel="preload">` не потрібен.

**Альтернативи:** 20 слотів по 18° — постери накладаються (окружність 2πr ≈ 2260 при 20×150 = 3000); більший радіус не вміщується в 766. Кільце з поточних ±5 без фіксованих слотів — тоді кожен крок перебудовує всі слоти, і анімація повороту неможлива.

### D4. Коли автопрокрутка дозволена

`canAutoplay = !reducedMotion && heroInView && documentVisible && !keyboardFocusInside` — чотири маленькі хуки в `src/lib/hooks/`:
- `useReducedMotion()` — `useSyncExternalStore` над `matchMedia('(prefers-reduced-motion: reduce)')`. Серверний знімок — `false`. Зміна 12 (`r3f-foundation`) планувала цей хук — він з'являється тут, і 12 його перевикористає;
- `useInView(ref)` — `IntersectionObserver`, `threshold: 0`: «повністю поза екраном»;
- `useDocumentVisible()` — `useSyncExternalStore` над `visibilitychange`;
- фокус — `focusin` / `focusout` на секції hero, з перевіркою `element.matches(':focus-visible')`. Клік мишею по кнопці в Chromium не дає `:focus-visible`, тож миша автопрокрутку не зупиняє, а Tab — зупиняє (spec «Keyboard focus holds the movie»).

Кнопка паузи прихована двічі: `motion-reduce:hidden` у CSS (без спалаху до гідратації) і `reducedMotion` у JS (кнопки немає в дереві доступності).

**Альтернатива — пауза на hover (APG Carousel):** не беремо. Дошка й R3F-картка цього не просять, а на desktop курсор майже завжди над hero, тож автопрокрутка фактично не працювала б.

### D5. Live-область: `polite` лише після дії користувача

Вміст поточного фільму (бейджі, мета, h1, опис) — у контейнері з `aria-live={ lastChange === 'user' ? 'polite' : 'off' }`. Автокроки не оголошуються, ручні — оголошуються. Так ніщо не говорить кожні 5 с, а користувач, що натиснув «Next movie», чує новий фільм. Це відповідає APG Carousel («aria-live off while rotating»).

Кнопки й посилання — поза live-областю, щоб не зачитувати «More details» щоразу.

### D6. Керування з'являється після гідратації

Стрілки й пауза без JS нічого не роблять. Група керування рендериться лише коли `useHydrated()` повертає `true`. Вона позиціонована абсолютно (desktop — праворуч унизу, mobile — над текстом на фіксованій висоті), тож її поява не зсуває розмітку. Без JS видно перший фільм і всі посилання (spec «Home works without JavaScript»).

Стрілки рядів — так само: без JS ряд прокручується пальцем, тачпадом чи Shift+колесом, а мертвих кнопок немає.

### D7. `CardRow` — scroll-snap + `scrollBy` + `IntersectionObserver`

`src/components/ui/CardRow.tsx`:

```tsx
<CardRow title={ m.section_trending_today() } items={ … } render={ … } variant="media" | "people" />
```

- `<section aria-labelledby>` → шапка (h2 + стрілки `md:flex`) → `<ul>` з `overflow-x-auto snap-x snap-mandatory`, `scrollbar-none` → `<li class="snap-start">`.
- **Ширини.** Desktop — `@utility card-row-5` / `card-row-6` в `app.css`: `flex: 0 0 calc((100% - (n−1)·gap) / n)`, як `card-grid`. Так довільні значення не потрапляють у JSX. Mobile — `basis-32` (128). Ряд виходить за падінги: `-mx-5 px-5 scroll-px-5`.
- **Стрілки:** `scrollBy({ left: ±крок, behavior })`, крок — одна картка з проміжком (від початку першого `li` до початку другого; рішення користувача 2026-12-15, спершу було `ul.clientWidth` — ціла видима ширина). `behavior` — `smooth`, або `auto` під reduced motion (явний параметр `scrollBy` перекриває CSS `scroll-behavior`). Snap сам вирівнює ряд на початок картки.
- **Стан стрілок:** `IntersectionObserver` з `root: ul` і `threshold: 0.99` на першому й останньому `li`. Перший видимий — «Previous» неактивна, останній видимий — «Next» неактивна. Оновлень на кожен піксель скролу немає (рішення master plan; без `scrollend`/`scrollsnapchange`).
- **Фокус:** браузер сам прокручує контейнер до сфокусованого посилання. `snap` після цього вирівнює ряд.
- Доступне ім'я списку — заголовок секції через `aria-labelledby` на `<ul>`.

`CardRow` не знає про тип карток: `render` дає `MediaCard` або `PersonTile`, як `CardGrid`.

### D8. Роут: чотири запити паралельно, люди фільтруються в компоненті

```ts
const homeQueries = () => {
    const locale = getLocale();
    return {
        hero: homeHeroQueryOptions({ locale }),
        today: trendingQueryOptions({ type: 'all', time: 'day', page: 1, locale }),
        people: trendingQueryOptions({ type: 'person', time: 'day', page: 1, locale }),
        week: trendingQueryOptions({ type: 'all', time: 'week', page: 1, locale })
    };
};
loader: ({ context }) => Promise.all(Object.values(homeQueries()).map(o => context.queryClient.ensureQueryData(o)))
```

- Вхід трендів збігається з тим, що будує `/trending` (`type: 'all', time: 'day', page: 1`), — ключ той самий (O6). Перевірка — e2e «Show all без нового запиту»: після кліку немає запиту `/_serverFn/…`.
- **Люди відфільтровуються в компоненті** (`card.media !== 'person'`, звужує тип до `MediaCard`). Альтернатива — окрема серверна операція «тренди без людей» — розщепила б запис кешу з `/trending`. Альтернатива `trending/movie` + `trending/tv` — два запити замість одного й власне злиття порядку TMDB.
- «Trending people» — `trending/person/day`: у `all/day` людей зазвичай 0–2 (у фікстурі — 0), ряду з них не вийде. Період — день: секція стоїть між двома «today/week», а дошка не вказує інакше. «Show all» → `/trending?type=person`.
- Підпис людини в ряду — `departmentLabel(card.department)` (`tmdbLabels`).
- `head` — лише `seo({ description: m.page_home_description() })`. Заголовок — назва сайту від `seo()` без `title` (D11).
- `FRESHNESS.list` і `cacheFor('list')` уже стоять у `loadX`: документ кешується на 1 год.

### D9. Розкладка компонентів

```
src/components/home/
  HomeHero.tsx          — секція hero: фон, шари світла, PosterRing, HeroInfo, HeroControls
  HeroInfo.tsx          — бейджі, мета, h1, опис, кнопки (live-область — D5)
  HeroControls.tsx      — група «Popular movies carousel»: стрілки, лічильник, пауза
  PosterRing.tsx        — CSS-кільце (D3)
  ringSlots.ts(+test)   — вікно слотів
  useHeroCarousel.ts(+test) — 👤
  TrendingRows.tsx      — три CardRow + «Show all»
src/components/ui/CardRow.tsx (+test)
src/lib/hooks/useReducedMotion.ts, useInView.ts, useDocumentVisible.ts
```

`HomeHero` отримує `HeroItem[]` пропсом, а не читає Query сам: його можна тестувати RTL без роутера даних, і R3F-сцена в зміні 13 вбудується всередину нього.

Промінь, пил і пляма світла — дрібні декоративні `div` з утилітами `beam` / `motes` / `pool` в `app.css`. У них `clip-path` і градієнти з дошки, які в класах були б довгими довільними значеннями. Ті самі шари потім ляжуть поверх R3F-канваса (R3F-картка: «the beam, dust and film grain are CSS layers over the canvas»).

### D10. Тести

- **Vitest (node):** `ringSlots` (вікно, менше 10 фільмів, від'ємна позиція); `useHeroCarousel` — 👤 червоні тести (`renderHook`, `vi.useFakeTimers`).
- **Vitest (jsdom, RTL):**
  - `HomeHero` — вміст першого фільму (`#1`, мета, h1, посилання на `/movies/{id}` і `/movies?type=popular`); невідомі рейтинг, рік, жанри й опис не рендеряться; next/previous оновлюють вміст і лічильник; `aria-live` `off` → `polite` після кліку; кільце `aria-hidden`; кнопки паузи немає під reduced motion (мок `matchMedia`);
  - `CardRow` — секція з ім'ям заголовка, список, стрілки й їхній стан за подіями `IntersectionObserver` (стаб у тесті, jsdom його не має);
  - `PersonTile` — 2:3.
- **Playwright** `tests/e2e/home.spec.ts`:
  - en / uk: секції в порядку, h1 = перший фільм фікстури, «Show all» з мовою;
  - hero: next / previous / по колу, лічильник;
  - автопрокрутка через `page.clock` (5 с → крок, пауза, Tab-фокус тримає фільм);
  - `emulateMedia({ reducedMotion: 'reduce' })` — без автопрокрутки й кнопки паузи;
  - desktop: 5 карток у ряду, «Next» прокручує, стан стрілок; mobile 390: стрілок немає, картки 128;
  - без JS — hero, ряди й посилання, керування немає;
  - «Show all trending today» → `/trending` без запиту `/_serverFn`;
  - CDN-заголовок `/` (переноситься з `data.spec.ts`).
- **Наявні e2e:** `getByTestId('popular-movies')` на `/` замінюється опорами головної (`home-hero`, ряд «Trending today»). `data.spec.ts` перевіряє h1 hero = перший фільм `movie-popular` і назви з `trending-all-day` у ряду.

### D11. Назва сайту в документі — з повідомлення, лого — ні

Рішення користувача (2026-12-15): на uk-сторінках `<title>`, `og:title` і `og:site_name` — «Фільмотека», лого лишається «Filmoteka».

- Нове повідомлення `page_site_name` (en «Filmoteka», uk «Фільмотека») — пара до наявного `page_site_description`. `page_home_title` видаляється: після цієї зміни h1 головної — назва фільму, і ключ нікому не потрібен.
- `seo()` кличе `m.page_site_name({}, { locale })`, якщо `locale` передано, інакше `m.page_site_name()`. І те, і те — у момент виклику `head()`, не на рівні модуля (CLAUDE.md, «`getLocale()` — лише в момент виклику»). Дочірні роути `locale` не передають: їхній `head()` виконується в контексті мови запиту, як і `m.*` у заголовках списків.
- `Logo.tsx` і `public/manifest.webmanifest` не змінюються. Лого — знак застосунку, однаковий обома мовами (на дошках так само). Маніфест — один статичний файл на сайт, без мови.

**Альтернатива:** параметр `siteName` у кожному виклику `seo()` — шість місць, які можна забути; назва сайту — не властивість сторінки.

## Відхилення від дошок

1. **Кільце не інтерактивне** (R3F-картка: клік, перетягування). CSS-кільце — fallback, інтерактив з'явиться в R3F-сцені (зміна 13). Керування — кнопки, як на дошках.
2. **Пауза, поки фокус з клавіатури в hero** — на дошці немає. Без неї ціль «More details» може змінитися під фокусом (WCAG 2.2.2 / APG Carousel).
3. **Керування hero і стрілки рядів з'являються лише після гідратації** (D6). Без JS вони нічого б не робили.
4. **Жанри — до трьох.** Mobile-дошка показує два, але це обрізання під ширину макета. Рядок мети переноситься, тож три вміщуються.
5. **«Trending people» — тренди за день, «Show all trending people» → `/trending?type=person`.** Обидві дошки ведуть на загальний `Trending`.
6. **Live-область hero — `off` під час автопрокрутки** (дошка має статичне `aria-live="polite"`). Інакше скрінрідер читав би новий фільм кожні 5 с.
7. **Hero від планшета — рівно 486, назва 72 → 100 плавно, опис обрізається** (рішення користувача 2026-12-15). Дошка дає 120 px і коротку назву («The Odyssey»), а справжні бувають на три рядки (фікстура: «Recep Ivedik 8 - Part 1: On Tab» → hero 559), і контент під hero стрибав би між фільмами. Тепер секція `md:h-121.5`; h1 — утиліта `hero-title` (`clamp`: 72 на 768, 100 на 1320, між ними лінійно), до 3 рядків; бейджі, мета, h1 і кнопки не стискаються, опис забирає решту висоти й обрізається по цілих рядках утилітою `fit-lines` (`max-height: round(down, 100%, 1lh)`). Обрізаний опис закінчується «…»: `line-clamp` потребує числа рядків, а воно залежить від висоти назви, тож `useFitLines` (`src/lib/hooks/`) міряє видимі й усі рядки і пише число в `--fit-lines`; без JS — обрізка по рядку без «…». Mobile без змін: hero росте з текстом.
8. **Без зерна плівки** (`.grain`, SVG `feTurbulence` поверх hero). Задачі його не передбачали; промінь, пил і пляма — є. Зерно додасться разом з R3F-сценою (R3F-картка: «beam, dust and film grain are CSS layers over the canvas»).
9. **Кольори тексту hero — з теми з прозорістю:** опис `text-text/80` (≈ `#c5c5c7` замість `#c8c8d2`), мета `text-text/85` (≈ `#d1d1d3` замість `#d4d4dc`). Різниця ≤ 3 одиниці на канал, окремих токенів не заводимо. Фон hero — новий токен `glow` (`#1d1810`).
10. **Натиснута пауза** — дошка показує лише ненатиснутий стан. Натиснута: іконка «Play» (що зробить натискання) і колір лампи на рамці й іконці.
11. **Hero mobile — відступи від верху hero 16 / 250 / 310, а не 76 / 310 / 370** (зауваження користувача 2026-12-15). На дошках хедер лежить поверх сторінки (`position: absolute`), і числа відраховано від верху екрана; у нас hero починається під хедером, тож від них віднято його висоту 60.

## Risks / Trade-offs

- [Safari по-різному рендерить `preserve-3d` з `overflow-hidden` і `rounded` на постерах кільця] → `isolation: isolate` на постері (як у `poster-lit`). **Автоматично звірити не можна:** WebKit, який постачає Playwright, на macOS не рендерить `preserve-3d` взагалі — ні headless, ні headed (мінімальний приклад: два квадрати на `translateZ(±100px)` малюються пласко, задній поверх переднього). Тож у Playwright WebKit кільце пласке, спереду видно віддзеркалений постер слота 5. Звірка — вручну в справжньому Safari (macOS і iOS) у 8.3. e2e не залежать від вигляду кільця.
- [10 постерів кільця — +150–250 KB на головній] → `priority` лише в переднього, решта `lazy` + `fetchpriority=low`. У зміні 13 R3F бере ті самі `w342` (бюджет R3F-картки: 8–10 текстур).
- [`useSyncExternalStore` з серверним знімком `reducedMotion = false`: до гідратації користувач з reduce бачить кнопку паузи] → `motion-reduce:hidden` ховає її з першого кадру.
- [`:focus-visible` після кліку мишею відрізняється між браузерами (Safari не фокусує кнопки кліком)] → у будь-якому разі клік мишею не ставить автопрокрутку на паузу, і це збігається зі spec. Тест — у Chromium.
- [`IntersectionObserver` з `threshold: 0.99` на `li` з дробовою шириною (`(100% − 96) / 5`) може не дати рівно 1.0] → поріг 0.99, а не 1.
- [Фейковий годинник Playwright і `IntersectionObserver` / `visibilitychange`] → кроки автопрокрутки перевіряються `page.clock.runFor`, видимість hero — прокруткою сторінки, а не підміною API.

## Migration Plan

Заглушка `/` замінюється головною. `data-testid="popular-movies"` зникає — e2e, що на нього спиралися, переходять на нові опори в тій самій зміні. `PersonTile` змінює пропорції, але поки що ніде не вжитий. Відкат — revert коміту зміни.

## Що тут вчити

- **Стан UI проти стану адреси.** Чому поточний фільм hero — `useState` / `useReducer`, а фільтр списку — search param (порівняй з `page-lists`, D7). Критерії: чи треба Back / посилання / CDN-кеш.
- **Таймери в React.** `setTimeout` в `useEffect` з cleanup, залежності ефекту як «перезапуск відліку». Чому без cleanup у StrictMode таймер подвоюється. React → «Synchronizing with Effects», «You Might Not Need an Effect» (розділ про скидання стану).
- **Тестування таймерів.** `vi.useFakeTimers()`, `vi.advanceTimersByTime`, `act` навколо кроків; `renderHook` з `@testing-library/react`. Vitest → «Mocking → Timers».
- **`useSyncExternalStore` для браузерних API.** `matchMedia`, `visibilitychange`; `getServerSnapshot` і чому гідратація не ламається. React → `useSyncExternalStore` («Subscribing to a browser API»).
- **Гідратація в TanStack Start.** `useHydrated` / `<ClientOnly>` — що бачить SSR і що з'являється після. Router → API → `ClientOnly`. У зміні 12 той самий `<ClientOnly>` загорне R3F-канвас.
- **CSS 3D.** `perspective`, `transform-style: preserve-3d`, `rotateY` + `translateZ` для кільця. Чому `position` необмежена (найкоротший поворот). Це підготовка до `ringPosition` у R3F (зміна 13): та сама геометрія, але в координатах three.js.
- **Доступна карусель.** APG «Carousel (Auto-Rotating)»: пауза, `aria-live` off/polite, пауза на фокусі. WCAG 2.2.2 «Pause, Stop, Hide».
- **Scroll snap + `IntersectionObserver`.** `scroll-snap-type`, `scroll-padding`, `scrollBy` з `behavior`; спостереження за крайніми елементами замість `onScroll`. MDN → «CSS scroll snap», «Intersection Observer API» (`root`, `threshold`).
- **Спільний кеш Router + Query.** Однаковий вхід `queryOptions` на головній і `/trending` → один ключ → немає запиту після «Show all». Як це побачити: Query Devtools або вкладка Network (`/_serverFn`).
