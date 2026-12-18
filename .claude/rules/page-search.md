---
paths:
  - "src/components/search/**"
  - "src/routes/search/**"
  - "src/tmdb/search*"
  - "src/components/ui/CountTabs*"
  - "tests/e2e/search.spec.ts"
---

# Пошук: сторінка й попап

Зміна `search`, вимоги — spec `search`; дошки `Search`, `SearchEmpty`,
`SearchStart`, `SearchPopover…` і їхні `Mobile-`.

- **Два роути** (D1): `src/routes/search/route.tsx` — каркас `/search` без
  `loader` (`validateSearch`, 404, заголовок, поле, фільтри, `<Outlet />`);
  `index.tsx` — `loader`, `head`, результати. Так `PendingPage` стає лише на
  місце результатів, а поле не розмонтовується посеред набору. Дані в каркас не
  переносити. Помилка дочірнього роуту → каркас рендерить лише `<Outlet />`
  (один h1 — від `ErrorPage`).
- **`activeQuery(text)`** (`searchQuery.ts`) — єдине правило «запит діє»: від 3
  символів без крайніх пробілів, інакше `null`. Ним користуються роут, поле й
  попап. Короткий запит — не 404, а стан без запиту; `loader` тоді в TMDB не
  ходить. `toText` — бо роутер читає `?query=1917` числом.
- **`useSearchTerm({ query, commit })`** (D4) — текст поля сторінки. Поле й керує
  адресою (`replace` після 300 мс, Enter чи blur), і слухає її: `sent` відрізняє
  власну навігацію від чужої. Не копіювати `query` у стан і не ставити
  `key={ query }` — загубиться набране або фокус.
- **`SearchField`** — один на сторінку й попап; справжня GET-форма для роботи без
  JS. `AdultSwitch` стоїть поза формою і прив'язаний атрибутом `form`.
- **Стани сторінки:** `SearchPrompt` і «Nothing found» — спільна панель
  `SearchNotice`; `SearchStatus` — оголошення результатів, живе в каркасі.
- **Попап:** `SearchTrigger` (посилання на `/search`, після гідратації звичайний
  клік відкриває діалог) → `SearchDialog` (`Modal size="search"`), монтується
  лише відкритим. Закриває його `router.subscribe('onBeforeNavigate')`, а не
  порівняння адрес.
- **Лише `useQuery`**, не `useSuspenseQuery`: попап у хедері, над яким немає межі
  помилки. `useSearchPreview(term)` повертає `query` — запит, **якому належить
  показане** (під час оновлення — попередній); вимкнений запит з
  `keepPreviousData` далі віддає старі дані, тож `data` без запиту — `undefined`.
- **`TrendingNow`** бере той самий запис кешу, що `/trending`; `multi` пошуку — це
  `all` трендів і лічильників.
- **`TrendingInstead`** — чипи під «No results», той самий запис `all`; підказка, тож
  без даних її просто немає.
- **Рядок попапа** — `SearchRow` на `RowFrame` (`src/components/cards/`), збіг —
  `Highlight` / `highlightParts`; HTML з рядків не збирати.
- **Тести:** мок e2e на будь-який запит віддає фікстури «the»; особливі —
  `SEARCH_NONE_QUERIES` (порожньо), `SEARCH_FAIL_QUERY` (500), сторінка понад
  `SEARCH_LAST_PAGE` (за межами) у `tests/e2e/tmdb-mock/scenarios.ts`. Повільну
  чи зламану відповідь у браузері дає `page.route` на `/_serverFn/`.
