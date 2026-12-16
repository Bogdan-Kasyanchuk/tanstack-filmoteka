## Why

`/movies/$id` і `/tv-shows/$id` досі заглушки з `app-shell-design-system`: крихти з `#id`, щоб картки мали куди вести. Шар даних для них готовий із `tmdb-data-layer`: деталі, credits, відео, рекомендації, відгуки, організації. Бракує самих сторінок. Без них каталог обривається на картці, а зміни 8 (Similar), 9 (сезон) і 14 (3D-постер) не мають на що спертися.

## What Changes

**Одна сторінка деталей для фільму й серіалу** (конвенція «Movie і TV — один медіа-модуль»). Порядок блоків — як на дошках: hero (на TV — разом із Creators), Overview і факти, таби секцій, Seasons (TV), Cast, Crew, Videos, Networks (TV), Production companies, Recommendations, Reviews, Trending today (рішення користувача 2026-12-15).
- **Hero:** бекдроп із затемненням, крихти, постер із CSS-нахилом і теплим відблиском. Цей постер стане fallback'ом R3F-сцени в зміні 14. Далі бейджі (MOVIE / TV SHOW, рік, 18+), назва (h1) і слоган. Плитки статистики: кільце User score 0–10 з кількістю голосів; тривалість (фільм) або кількість сезонів і епізодів (серіал). Ще жанри, соцмережі та кнопки «Watch trailer» і «Similar movies» / «Similar TV shows».
- **Overview + факти:** опис обрізано до 9 рядків на desktop і до 5 на mobile, з «Read more» / «Read less». Факти фільму: Release, Original language, Budget, Revenue, Spoken languages, Countries, WebSite. Факти серіалу: First / Last air date, Type, Original language, Spoken languages, Countries, WebSite. Невідоме значення не показується.
- **Таби секцій** — навігація-якорі з лічильниками: Seasons (TV), Cast, Crew, Videos, Networks (TV), Production companies, Recommendations, Reviews. Лічильника немає лише в Recommendations. На desktop панель прилипає під хедером, на mobile гортається з затуханням країв. Поточна секція позначена. Порожня секція не показується разом зі своїм табом.
- **Seasons (TV):** картки сезонів (постер, Air date, Episodes, Rating), Specials — у кінці.
- **Cast:** ряд-карусель на 8 видимих (mobile — 128 px). **Crew:** список за відділами TMDB, людина у відділі один раз з усіма посадами, повний список без «All crew».
- **Videos:** ряд на 4 прев'ю-фасади. Клік відкриває **модалку відео** (`<dialog>`, нові дошки `VideoModal` / `MobileVideoModal`): плеєр `youtube-nocookie`, гортання ← N / M →, «Watch on YouTube». «Watch trailer» відкриває ту саму модалку з першим відео. Без JS прев'ю — посилання на YouTube, а «Watch trailer» — якір `#videos`.
- **Recommendations:** сітка карток. Перша сторінка приходить із деталей, «Load more» дотягує наступну. Помилка дотягування не ховає вже показане (баг 4.1).
- **Reviews:** спершу 6, «Load more» показує ще 6 і дотягує наступну сторінку TMDB, коли завантажене скінчилося. Картка: аватар, ім'я, @username, оцінка, текст із «Read more», бейджі Created / Updated. Відгук без тексту не показується (баг 5.2).
- **Creators (TV)** — у hero з підписом «Created by»: на desktop — скляна панель праворуч від назви, на mobile — над кнопками. **Networks (TV)** і **Production companies** — картки з лого, назвою, країною та «i». «i» відкриває попап організації (`popover` + `@floating-ui/dom`): WebSite, Headquarters, Parent company, опис зі станами завантаження, помилки й «немає даних».
- **Trending today** того самого типу (`trending/movie|tv/day`) з «All trending movies today» → `/trending?type=movie` (для TV — `?type=tv`). Перехід не робить нового запиту: кеш спільний зі списком.
- **Документ:** заголовок `<назва> | <сайт>`, опис — `page_movie_description` / `page_tv_show_description`, preload LCP-постера.
- **Невалідний id** (`/movies/abc`, `/movies/0`) і неіснуючий тайтл дають 404.
- **Дані:** hero, Overview, Cast, Crew, Videos, компанії й Recommendations приходять з одного запиту деталей. SSR паралельно чекає на нього, на Trending today і на першу сторінку відгуків, тож сторінка приходить цілою: без скелетонів, без стрибків, з лічильником Reviews у табах. Тренди мусять встигнути до заголовків відповіді (клас `list`, CDN-кеш документа 1 год). Помилка відгуків ховає лише їх. Стрімінг відгуків свідомо не робимо (рішення користувача 2026-12-15); переглянемо після замірів TTFB на деплої.
- **Заглушки роутів** `/movies/$id/similar`, `/tv-shows/$id/similar` і `/tv-shows/$id/season/$season`, щоб кнопка Similar і картки сезонів мали куди вести. Наповнять їх зміни 8 і 9.
- **ui-kit:** «Expandable text» (Read more), «Section tabs», «Video previews and player», «Person rows» (рядок людини з аватаром 44). Нові варіанти «Card row»: `cast` (8 видимих) і `videos` (4 видимих).
- **Нова залежність:** `@floating-ui/dom` — позиція попапа організації (рішення master plan: anchor positioning у Firefox немає).

**Режим роботи (👤 — пише користувач, 🤖 кладе червоні тести й підказки):**
- 👤 **роут `/movies/$id`:** `params.parse` (невалідний id → 404), `loader` з `ensureQueryData` деталей, `head` з `loaderData` (назва, опис, preload постера). TV-роут 🤖 повторює за цим зразком;
- 👤 **паралельний `loader`, відгуки не ламають сторінку:** деталі, тренди й відгуки — в одному `Promise.all`; відгуки — `prefetchInfiniteQuery`, тож їхня помилка не дає сторінки помилки; сторінка з того самого стану запиту вирішує, чи є секція Reviews і її пункт у табах;
- 👤 **«Load more» без втрати секції:** `infiniteQueryOptions` рекомендацій з першою сторінкою з деталей, `useInfiniteQuery`, помилка наступної сторінки не ховає показане.
- 🤖 — решта: розмітка, ui-kit, модалка, попап, таби, повідомлення, фікстури, тести й e2e.

## Реєстр master plan

**Баги:**
- **4.1** — помилка «Load more» (рекомендації й відгуки) лишає показане й дає повторити.
- **5.2** — відгук без тексту не рендериться, порожніх рамок немає.
- **5.4** — факти TV без порожніх рядків «Type:» / «Original language:»: невідоме не показується.
- **5.1 (частина 7)** — невідомі runtime, budget, revenue, оцінка відгуку не показуються як нуль (дані — зміна 2).
- **3.1 (частина 7)** — рекомендації між сторінками з ключем `card.key`. **3.2 (частина 7)** — crew за відділами без дублів людини.
- **6.1, 6.2, 5.3 (частина 7)** — сторінка показує en-фолбек опису, назви мов і країн мовою сторінки, підписи відділів і типу шоу з `tmdbLabels`.
- **9.3 (частина 7)** — бекдроп з `alt=""`; підписи соцмереж — назви мереж, а не сирі ключі.

**Оптимізації:**
- **O7 (частина 7)** — `loader(ensureQueryData)` → `useSuspenseQuery`, без `PrefetchSuspense` / `withNotFound`.
- **O9 (частина 7)** — одна сторінка й один набір компонентів для Movie і TV.
- **O10** — фасад відео замість iframe на кожне відео.
- **O11 (частина 7)** — бекдроп ≤ `w1280` з `fetchpriority="low"`, preload лише LCP-постера.
- **O12 (частина 7)** — каруселі на `CardRow`, попап без Radix (`popover` + `@floating-ui/dom`), Read more без react-truncate.
- **O6 (частина 7)** — Trending today ділить запис кешу з `/trending?type=movie|tv`.

## Дошки канвасу

Звірка — канвас «Filmoteka Redesign» `1797342557-1c59`:
- `Detail` (1440), `MobileDetail` (390), `TVShow` (1440), `MobileTV` (390);
- `VideoModal`, `MobileVideoModal` — нові, додані на початку цієї зміни (каркас модалки епізоду); на чотирьох дошках деталей Production companies переставлено одразу після Videos (перед Recommendations) і додано в таби з лічильником, якір `#companies`;
- `Projector` — теплий відблиск постера; `R3F` — «Depth poster» (поведінка нахилу, reduced motion);
- журнал (`handoff`, `handoff2`): «Movie/TV/Season/Person hero», «Movie/TV mobile», «Overview / Biography», «Плитки статистики», «Картки компаній», «Картка сезону», «Таби», «Cast/Crew», «Відгуки», «Відео», «Movie/TV: унизу Trending today», «Рев'ю 8.12 — Movie/TV», «Попап компанії/мережі», «ВІДЕО (15.12)».

## Capabilities

### New Capabilities
- `media-details-page`: сторінка фільму й серіалу — адреса й 404, hero, статистика, Overview і факти, таби секцій, Seasons, Cast, Crew, Videos і модалка, Recommendations з «Load more», Creators у hero, Networks і Production companies з попапом організації, Reviews, Trending today, документ, рендер на сервері разом із відгуками, робота без JavaScript.

### Modified Capabilities
- `ui-kit`: нові вимоги «Expandable text», «Section tabs», «Video previews and player», «Person rows»; «Card row» — варіанти рядів Cast (8 видимих) і Videos (4 видимих).

## Impact

- **Роути:** `src/routes/movies/$id.tsx`, `src/routes/tv-shows/$id.tsx` — заглушки стають сторінками. Нові заглушки — `movies/$id_.similar.tsx`, `tv-shows/$id_.similar.tsx`, `tv-shows/$id_.season.$season.tsx` (поза вкладенням у деталі).
- **Компоненти:** новий `src/components/details/` (сторінка, hero, факти, таби, секції, модалка відео, попап організації). `src/components/ui/`: `ExpandableText`, `SectionTabs`, `PersonRow`, варіанти `CardRow`. Нові іконки (соцмережі, «i», ×).
- **Дані:** `src/tmdb/media.ts` — `infiniteQueryOptions` для рекомендацій і відгуків (без нових server fn). Нові фікстури: `trending/movie/day`, `trending/tv/day` (en, uk), `tv/1396/reviews` (en); `scripts/record-tmdb-fixtures.ts`, `fixtures.test.ts`.
- **Документ:** `src/routes/__root.tsx` — `<noscript>`-стиль: без JS обрізаний текст розгортається, а кнопок Read more немає.
- **Стилі:** `src/styles/app.css` — `card-row-4`, `card-row-8`, keyframes `tilt`, відблиск постера.
- **Повідомлення:** `messages/en.json`, `messages/uk.json` — підписи табів і секцій, кнопок, плиток, модалки, попапа, соцмереж. Частина ключів (`field_*`, `section_*`, `count_*`, `page_*_description`) уже є.
- **Залежності:** `@floating-ui/dom`.
- **Тести:** Vitest — роут (👤 червоні), infinite-опції й «Load more» (👤 червоні), компоненти сторінки (RTL на фікстурах 550 і 1396), ui-kit. Playwright — новий `tests/e2e/details.spec.ts` (en/uk, desktop/mobile, 404, модалка, попап, Load more, відгуки в HTML і їхня помилка, без JS, reduced motion).
- **Документація:** `CLAUDE.md` (розділ «Сторінки деталей»), `migration-master-plan.md` (✅ для зміни 7).
