## 1. Фундамент

Чернетка коду для 1.2–1.6 лежить у `git stash` із назвою «search: група 1 (фундамент), зроблено до apply»; її тести Vitest були зелені. Почати з `git stash list` і `git stash apply` цього запису, перевірити за задачами нижче й лише тоді позначати їх.

- [x] 1.1 🤖 Перевірити версію канвасу. Якщо вже не `1797605770-1951` — перечитати дванадцять дошок пошуку й журнал, записати нову версію в design.md (Context). Перевірка — у design.md актуальна версія; розбіжності виправлені в артефактах або їх немає.
- [x] 1.2 🤖 Повідомлення en і uk (D11): нові ключі, коротший `placeholder_search`, прибрані невикористані `status_no_results*`. У чернетці зі stash бракує `status_search_start` і `status_search_start_description` — додати. Перевірка — `yarn i18n:compile && yarn vitest run src/lib/messages.test.ts` зелений; `grep -rn status_no_results src messages` показує лише чинні ключі.
- [x] 1.3 🤖 `SEARCH_TYPES` у `src/tmdb/search.ts`; `src/components/search/searchQuery.ts` з тестом (D2): `MIN_QUERY_LENGTH`, `activeQuery` (пробіли, 2 і 3 символи, емодзі як один символ), `toText` (1917, `true`, `null` → рядок; масив — без змін). Перевірка — `yarn vitest run src/components/search src/tmdb/search.test.ts` зелений.
- [x] 1.4 🤖 `src/components/search/highlightParts.ts` з тестом (D8): без регістру, кілька входжень, кирилиця, `c++ (` як звичайний текст, без збігу — одна частина, сума частин дорівнює назві. Перевірка — `yarn vitest run src/components/search` зелений.
- [x] 1.5 🤖 `src/lib/hooks/useDebouncedValue.ts` з тестом на фейкових таймерах (D10): проміжні значення не проходять, розмонтування скасовує таймер. Перевірка — `yarn vitest run src/lib/hooks` зелений.
- [x] 1.6 🤖 Мок TMDB для e2e (D12): `scenario` отримує `searchParams`; `zorro` і `xyzq` — порожня перша сторінка, `the` з `page` від 50 — порожні результати. Перевірка — `curl` до запущеного мока для трьох випадків; `yarn test:e2e data` зелений, як до зміни.

## 2. Спільні частини

- [x] 2.1 🤖 `src/components/ui/tabClasses.ts` з класів `SearchParamTabs`; `src/components/ui/CountTabs.tsx` з тестом (D7): `aria-pressed`, кількість, `disabled`, вибір. Перевірка — `yarn vitest run src/components/ui` зелений, тести `SearchParamTabs` без змін.
- [x] 2.2 🤖 `src/components/cards/RowFrame.tsx` із `CreditRow`; `SearchRow` і `Highlight` (D8; spec «Search preview in the popup»). RTL: фільм з рейтингом, серіал без року, людина без фото — ініціали й відділ; доступне ім'я «The Odyssey Movie · 2026 …» не розірване `<mark>`; посилання на свою сторінку. Перевірка — `yarn vitest run src/components/search src/components/person src/components/cards` зелений, тести `CreditRow` без змін.
- [x] 2.3 🤖 `SearchField` з тестом (D5; spec «Search works without JavaScript»): `role="search"`, `action` мовою сторінки, приховане поле типу лише не для `multi`, «Clear search» лише в непорожнього поля, підказка через `aria-describedby`. Перевірка — `yarn vitest run src/components/search` зелений.
- [x] 2.4 🤖 `Modal` — `size: 'search'`; `IconLink` — `onClick` і `aria-haspopup` (D9). Перевірка — `yarn vitest run src/components/ui` зелений; інші модалки виглядають як раніше.

## 3. Сторінка пошуку

- [x] 3.1 🤖 `useSearchTerm` з тестом на фейкових таймерах (D4; spec «Search as you type», «Field follows the address»):
  - «the» → один `commit` через 300 мс; `flush` — одразу й без другого після паузи;
  - «the » після «the» і «th» — без `commit`; порожнє поле — `commit('')`;
  - адреса наздогнала власний `commit`, а в полі вже «the wi» — текст лишається, навіть якщо «the wire» вже відправлено;
  - Back («wire» → «the») і Forward — текст з адреси, таймер скасовано;
  - `clear` — один `commit('')`.

  Перевірка — `yarn vitest run src/components/search/useSearchTerm` зелений.
- [x] 3.2 🤖 Каркас `src/routes/search/route.tsx` замість `src/routes/search.tsx` (D1, D2, D6): схема, 404, заголовок, поле, `SearchParamTabs`, Adult, `<Outlet />`; при помилці дочірнього роуту — лише `<Outlet />`. Тести опцій роуту: дефолти, `1917`, `type=collection`, `adult=foo`, `page=0`. RTL Adult: стан, push з `adult` без `page`. Перевірка — `yarn vitest run src/routes/search src/components/search` і `yarn typecheck` зелені.
- [x] 3.3 🤖 `src/routes/search/index.tsx` (D3): `loaderDeps`, `loader`, `head`; `SearchPrompt` («Start your search», D11) і «Nothing found» на спільній панелі, `SearchResults`. Тести: без запиту — заголовок «Start your search», без «Nothing found» і «Clear search»; короткий запит не кличе `ensureQueryData`; ключ запису з мовою; назви «Search», «Results for “the”: Movies, page 2» і uk; порожній результат — «Clear search» без `query`; оголошення результатів. Перевірка — `yarn vitest run src/routes/search src/components/search` зелений.
- [x] 3.4 🤖 e2e сторінки — `tests/e2e/search.spec.ts`, за сценаріями spec: адреса й 404 (`?query=1917`, тип, сторінка 50 — повна сторінка 404 з одним h1), порожня й коротка, набір без записів в історії, Back і Forward, фільтр до кінця паузи, повільна відповідь понад секунду — фокус і текст у полі, набір до гідратації, помилка даних — `ErrorPage` з одним h1, `no-store`, без JS (форма з типом, en і uk). Перевірка — `yarn test:e2e search` зелений (без запущеного `yarn dev`).

## 4. Попап

- [x] 4.1 🤖 `TrendingNow` (4 записи, тип, «See all», помилка з «Try again») і `PreviewGroups` (All — до 3 у групі, тип — до 5, без порожніх груп; скелетон; «No results for …»; помилка) з RTL (D10; spec «Trending in the popup», «Popup without results or with a failure»). Перевірка — `yarn vitest run src/components/search` зелений.
- [x] 4.2 🤖 `useSearchPreview` — спершу червоний тест `useSearchPreview.test.tsx` (jsdom, `QueryClientProvider`, `vi.mock('@/tmdb/search')` як у `Reviews.test.tsx`), потім хук (D10; spec «Search preview in the popup»):
  - «th» і «   » — server fn не викликано, `data` немає;
  - «t», «th», «the» підряд — один виклик, із `query: 'the'`, `adult: false` і мовою сторінки;
  - «the» → «wire»: до відповіді `data` — від «the», `updating` — `true`; потім — від «wire»;
  - відповідь «the» приходить після «wire» — `data` від «wire»;
  - «the» → «» — `data` зникає одразу, без 300 мс;
  - помилка — `failed`, `retry()` робить новий запит.

  Перевірка — тест падав на відсутньому хуку, а після реалізації `yarn vitest run src/components/search/useSearchPreview` зелений.
- [x] 4.3 🤖 `SearchDialog` з готових частин — спершу червоний тест `SearchDialog.test.tsx` (`renderAtUrl`, `stubDialog`), потім компонент (D9; spec «Search popup», «From the popup to the search page»):
  - відкрито — «Trending now» і таби без кількостей; «the» — прев'ю з кількостями, `10,000+`;
  - вибір «Movies» — без нового виклику; новий запит без фільмів — поточний знову All (обчислюється, а не зберігається в стані);
  - Enter — `/search?query=the&type=tv`, без перезавантаження, за текстом у полі, а не затриманим; «th» — переходу немає;
  - будь-який перехід, навіть на ту саму адресу, кличе `onClose` один раз; розмонтування знімає підписку;
  - діалог має ім'я «Search», стани завантаження й «No results» оголошуються.

  Перевірка — тест падав до реалізації, після неї `yarn vitest run src/components/search/SearchDialog` зелений.
- [x] 4.4 🤖 `SearchTrigger` у `Header` замість `IconLink` (D9): клік після гідратації відкриває попап, Ctrl/Cmd-клік і сторінка без JS — посилання на `/search`; у хедері немає `useSuspenseQuery`. Перевірка — `yarn vitest run src/components/search src/components/shell` зелений.
- [x] 4.5 🤖 e2e попапа в `search.spec.ts`: фокус і Esc з непорожнім полем, клік поза вікном, Tab не виходить із діалогу, тренди й прев'ю, `zorro`, помилка прев'ю й «Try again», перехід без перезавантаження, Back після картки — попап закрито, попап на самій `/search`, 390×844 на весь екран, без JS. Наявний тест фокуса хедера в `shell.spec.ts` — без змін. Перевірка — `yarn test:e2e search shell` зелений.
- [x] 4.6 🤖 «Trending instead» у попапі без результатів (D10, рішення користувача 2026-12-18; spec «Popup without results or with a failure»): `TrendingInstead` з RTL — 4 посилання, без даних чи при помилці — нічого; e2e `zorro`. Перевірка — `yarn vitest run src/components/search` і `yarn test:e2e search` зелені.

## 5. Завершення

- [x] 5.1 🤖 Ревізія формату: `scan_classnames`, `scan_cn_order`, `scan_values`, `scan_arrows` зі скіла `tailwind-format`. Перевірка — сканери без зауважень по змінених файлах.
- [x] 5.2 🤖 Звірка в браузері з дошками на 1440 і 390, проміжно на 768 і 1024: сторінка (без запиту, результати, порожньо), попап (тренди, прев'ю, порожньо), довгий запит і довгі назви, uk; консоль без помилок гідратації. Перевірка — скриншоти; розбіжності виправлені або записані у «Відхилення від дошок».
- [x] 5.3 🤖 `scripts/check-deploy.ts`: назви `/search?query=the` і `/uk/search`, відповідь пошуку не потрапляє в кеш CDN, `?type=collection` — 404. Перевірка — `yarn lint && yarn typecheck` зелені; запуск на деплої — у 5.6.
- [x] 5.4 🤖 Документація: `.claude/rules/page-search.md` (каркас і `<Outlet />`, `useSearchTerm`, `activeQuery`, попап, мок e2e) і рядок у таблиці `CLAUDE.md`; `CountTabs`, `RowFrame`, `useDebouncedValue` — у переліках там, де вони є; `migration-master-plan.md` — 11 ✅ з датою, попап — 🤖 замість 👤 (рішення користувача 2026-12-18), баги 1.3, 2.1–2.6, 3.1, 9.2, оптимізації O9 і O12. Перевірка — `git diff` цих файлів.
- [x] 5.5 🤖 Повна перевірка: `yarn check`, `yarn specs:check`, `yarn test:e2e`. Перевірка — усі три зелені.
- [ ] 5.6 🤖 Після згоди користувача на коміт, push і PR у `develop` — створити PR, дочекатися preview-деплою Netlify (адреса — у перевірках PR) і запустити `node scripts/check-deploy.ts <url>`. Перевірка — усі перевірки скрипта зелені. ⏳ `check-deploy` відкладено: Netlify недоступний, вичерпано ліміти (рішення користувача 2026-12-18).
