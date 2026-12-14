## Why

Фундамент готовий: дані, мова, shell, картки й пагінація вже є. Але `/movies`, `/tv-shows` і `/people` досі заглушки з самим заголовком, а трендів немає зовсім. Це перша зміна фази B. На ній уперше складається повний патерн сторінки TanStack: `validateSearch` → `loaderDeps` → `loader` → `head` → `useSuspenseQuery`. Наступні сторінки (6–11) його повторюватимуть, тому патерн треба закласти зараз, поки сторінки ще прості.

## What Changes

**Чотири сторінки списків** (крихти → h1 → підзаголовок → фільтри → сітка карток → пагінація, як на дошках):
- **Movies** `/movies`: списки Now playing (за замовчуванням), Popular, Top rated, Upcoming. Підзаголовок залежить від списку («Movies that are currently in theatres» тощо).
- **TV Shows** `/tv-shows`: Airing today (за замовчуванням), On the air, Popular, Top rated.
- **People** `/people`: популярні люди, без фільтрів.
- **Trending** `/trending`: новий роут. Дві групи фільтрів: період Today (за замовчуванням) / This week і тип All (за замовчуванням) / Movies / TV Shows / People. Змішаний список показується через `MultiCard`. У меню й таб-барі пункту немає (як на дошках). Сюди ведуть «Show all» з головної (зміна 6) і з детальних сторінок (зміна 7).

**Стан сторінки — у search params:**
- адреси на кшталт `/movies?type=top_rated&page=2` і `/trending?time=week&type=person`;
- значення за замовчуванням і page 1 у адресі не пишуться;
- невідоме значення (`?type=550`, `?page=abc`, `?page=0`, `?page=501`) дає сторінку 404 з HTTP-статусом 404, а не 500 і не чужі дані;
- `page` за межами наявних сторінок теж дає 404 (сигнал «не знайдено» вже є в шарі даних).

**Фільтри — спільний компонент `SearchParamTabs`** (ui-kit, O9):
- група посилань з доступним ім'ям, кожне посилання змінює один search param;
- перемикання скидає `page` і не чіпає інших search params; поточний пункт позначений;
- працює без JavaScript, Back/Forward повертає попередній фільтр;
- desktop — сегменти в «пігулці», mobile — чипи з горизонтальною прокруткою і затуханням країв.

Замість чотирьох `Filter` старого проекту — один компонент.

**Заголовки документа й опис** залежать від списку і сторінки: «Movies: Top rated, page 2 | Filmoteka». Опис збігається з підзаголовком.

**Дані:** операції `mediaList`, `peopleList`, `trending` уже є (`src/tmdb/lists.ts`). Головна й `/trending` з тим самим входом ділять один запис кешу. До набору додаються фікстури `movie/now_playing` (список `/movies` за замовчуванням), `trending/all/week` і `trending/person/day` (у трендах за день немає жодної людини) обома мовами.

**Повідомлення:** «Trending», «Today», «This week», «Page N» у заголовку документа, доступні імена груп фільтрів — в обидва `messages/*.json`.

**Режим роботи:**
- 👤 **роут Movies**: `validateSearch` + `onError` (невалідний search → 404) + `loaderDeps` + `loader` + `head`. До нього 🤖 кладе червоні тести.
- 🤖 TV Shows, People і Trending — за патерном Movies після рев'ю 👤-задачі. Спільна частина Movies і TV (один медіа-модуль, без близнюків) — теж 🤖.

## Реєстр master plan

**Баги:**
- **1.1** — `?type=` валідується: невідомий тип дає 404, а не 500 чи чужий список, і не підписується як «Upcoming».
- **1.2 (частина 5)** — фільтри ведуть на адресу без `page`, тобто на одну адресу page 1. Пошук лишається за зміною 11.
- **1.5** — заголовок і опис документа різні для кожного списку й сторінки.
- **3.1 (частина 5)** — у змішаному списку трендів ключ картки `${media}-${id}`: фільм і серіал з однаковим id не злипаються.

**Оптимізації:**
- **O7 (частина 5)** — жодних ручних пар key+fn: `queryOptions` з шару даних → `loader(ensureQueryData)` → `useSuspenseQuery`.
- **O9 (частина 5)** — один `/trending` замість копій day/week, один `SearchParamTabs` замість чотирьох `Filter`, одна сторінка медіа-списку для Movie і TV. `/trending/$time` з master plan замінено search param `time`, бо дошка показує період фільтром поруч із типом (design.md, D1).

## Дошки канвасу

Звірка — канвас «Filmoteka Redesign» `1797240528-36ba`:
- `Movies`, `MobileMovies`;
- `TVShows`, `MobileTVShows`;
- `People`, `MobilePeople`;
- `Trending`, `MobileTrending`;
- журнал (`canvas.json`, нотатки `handoff`, `handoff2`): «Списки», «Фільтри 14», «Звірка 29.11» (таб-бар без активної вкладки на Trending).

## Capabilities

### New Capabilities
- `list-pages`: сторінки Movies, TV Shows, People і Trending. Адреса списку й сторінки, значення за замовчуванням, 404 на невалідний search і на сторінку за межами, вміст сторінки (заголовок, підзаголовок, фільтри, сітка, пагінація), заголовок документа й опис, спільний кеш з головною, робота без JavaScript.

### Modified Capabilities
- `ui-kit`: нова вимога «Filter tabs» — група фільтрів-посилань на search param: доступне ім'я групи, позначка поточного, скидання `page`, решта search params незмінна, адреса без значення за замовчуванням, вигляд desktop і mobile.

## Impact

- **Роути:** `src/routes/movies/index.tsx`, `tv-shows/index.tsx`, `people/index.tsx` — заглушки стають сторінками; новий `src/routes/trending.tsx`; `src/routeTree.gen.ts` перегенерується.
- **Компоненти:** новий `src/components/ui/SearchParamTabs.tsx`; спільна сторінка медіа-списку (Movie/TV) і розмітка сторінки списку — у `src/components/lists/`.
- **Дані:** без нових операцій. Схеми search params сторінок — поруч з роутами або в `src/lib/`; вони перевикористовують `MAX_PAGE` і переліки типів з `src/tmdb/lists.ts`.
- **Фікстури:** `scripts/record-tmdb-fixtures.ts` + `tests/fixtures/tmdb/` + `src/tmdb/schemas/fixtures.test.ts` — три нові записи.
- **Повідомлення:** `messages/en.json`, `messages/uk.json`.
- **Тести:** Vitest — схеми search, опції роуту Movies, `SearchParamTabs`; Playwright — новий `tests/e2e/lists.spec.ts` (en і uk, desktop і mobile, без JS).
- **Залежності:** нових немає.
- **Документація:** `CLAUDE.md` (патерн сторінки списку), `migration-master-plan.md` (позначки ✅ для 1.1, 1.2, 1.5, 3.1, O7, O9, зміна `/trending/$time` → `?time`).
