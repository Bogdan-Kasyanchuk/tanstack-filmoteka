## Context

Мотивація — proposal.md, вимоги — spec `search`. Від чого відштовхуємося:

- **Канвас «Filmoteka Redesign» `1797605770-1951`** (2026-12-18). Звірено дванадцять дошок із proposal і журнал (`handoff`, `handoff2`). Між дошкою й журналом перемагає журнал.
- **Дані готові** (`src/tmdb/search.ts`): `searchQueryOptions` (`multi` / `movie` / `tv` / `person`, сторінка за межами → `notFound()`, клас `search` → `no-store`) і `searchPreviewQueryOptions` (три запити паралельно, до 5 карток типу, лічильники з `capped`). Запит обрізається й не може бути порожнім.
- **Заглушка** `src/routes/search.tsx` і посилання на неї в `Header` (`IconLink`).
- **Хедер стоїть у `shellComponent`**, над ним немає межі помилки: нічого, що кидає під час рендеру. `QueryClientProvider` для нього є — його додає `router.options.Wrap`.
- **Роутер** (`react-router` 1.171), перевірено в коді:
  - `defaultPendingComponent` після 1 с замінює вміст матча, чий `loader` чекає. Якщо поле живе в тому самому матчі, воно розмонтується посеред набору;
  - `notFound()` з `loader` дочірнього роуту спливає до найближчого `notFoundComponent`, тобто до кореня;
  - помилка `loader` лишається в дочірньому матчі. `errorComponent: false` не допоможе: на сервері роутер тоді рендерить вбудовану заглушку;
  - search читається через `JSON.parse`: `?query=1917` — число, `?query=true` — boolean. Сам роутер пише такі рядки в лапках, тож його посилання безпечні, а форма без JS і ручна адреса — ні.

## Goals / Non-Goals

**Goals:**
- Адреса — єдине джерело стану сторінки пошуку; у поля є лише текст, який ще не став адресою.
- Поле не перемонтовується, доки користувач на `/search`.
- Один компонент поля, рядка й табів для сторінки й попапа.

**Non-Goals:**
- Адреса для відкритого попапа.
- Керування списком у попапі стрілками (combobox): результати — посилання, до них веде Tab.
- Пошук від 1–2 символів (див. Risks).
- Зміни server fn і view model пошуку.

## Decisions

### D1. Каркас і результати — два роути

`src/routes/search/route.tsx` (`/search`) — каркас: `validateSearch`, `search.middlewares`, `onError`, заголовок, поле, фільтри, `<Outlet />`. Без `loader`.
`src/routes/search/index.tsx` (`/search/`) — `loaderDeps`, `loader`, `head`, результати. Search успадковує від батька.

Так очікування, довше за секунду, показує `PendingPage` лише під полем, а поле лишається змонтованим. Вимога `app-shell` «Loading page» виконується без винятків.

- **404** — `notFound()` спливає до кореня: повна сторінка «не знайдено».
- **Помилка** — каркас дивиться `useChildMatches` і, коли дочірній матч у стані `error`, рендерить лише `<Outlet />`. Тоді `ErrorPage` — вся сторінка, з одним h1.

**Оголошення результатів** — `SearchStatus` (`role="status"`) у каркасі, а не поруч із сіткою: регіон, що з'являється разом із текстом, зазвичай не оголошують. Текст називає запит, тип, Adult і сторінку.

*Альтернативи:* один роут із `pendingMs: Infinity` — порушує «Loading page» для переходів ззовні; неблокуючий `loader` і власний `<Suspense>` — два способи вантажити дані в проекті й окрема обробка 404.

### D2. Схема search

```ts
const searchSearch = z.object({
    query: z.preprocess(toText, z.string().trim()).default(''),
    type: z.enum(SEARCH_TYPES).default('multi'),
    adult: z.boolean().default(false),
    page: page.default(1)
});
```

- `SEARCH_TYPES` експортується з `src/tmdb/search.ts` — одне джерело для server fn і роуту.
- `toText` повертає рядком число, boolean і `null`; решту лишає схемі, і масив чи об'єкт дає 404. Сервер після цього перенаправляє `?query=1917` на канонічну `?query=%221917%22` — це поведінка роутера, не наша.
- `stripSearchParams({ query: '', type: 'multi', adult: false, page: 1 })`, `onError: notFoundOnInvalidSearch` — як на списках.
- Короткий запит — **не** помилка адреси: сторінка показує стан без запиту.

`src/components/search/searchQuery.ts`: `MIN_QUERY_LENGTH = 3`, `activeQuery(text)` — обрізаний запит або `null`, якщо він коротший. Довжина — в символах (`[ ...text ].length`), а не в UTF-16. Єдине місце цього правила для роуту, поля й попапа.

### D3. `loader` без запиту не ходить у TMDB

`loaderDeps` — `{ query, type, adult, page }`. `loader`: `activeQuery(query) === null` → нічого; інакше `ensureQueryData(searchQueryOptions({ …, locale: getLocale() }))`. Компонент ділиться на `SearchPrompt` (без хука даних) і `SearchResults` (`useSuspenseQuery`), щоб хук не був умовним.

`head` — `listTitle(m.section_search_results({ query }), type === 'multi' ? [] : [ підпис ], page)`, без запиту — `m.nav_search()`. Опис — `m.page_search_description()`.

### D4. Поле: текст, побачена адреса і власні запити в дорозі

`useSearchTerm({ query, commit })` повертає `{ term, setTerm, flush, clear }`:

| Подія | Дія |
|---|---|
| набір | `term`; через 300 мс — `flush` |
| `flush` (пауза, Enter, blur) | `next = term.trim()`; якщо `next` має 1–2 символи або дорівнює останньому відомому запиту — нічого; інакше додати `next` у `sent` і `commit(next)` |
| `clear` | `term = ''`, далі як `flush` |
| `query` з адреси змінився і є в `sent` | це власна навігація: прибрати із `sent` його й давніші, `term` не чіпати |
| адреса дорівнює останньому в `sent` | усе дочекалося: `sent` порожній (проміжні запити роутер скасував, адресою вони вже не стануть) |
| `query` з адреси змінився й немає в `sent` | чужа навігація: `term = query`, `sent` порожній |

Стан — `term`, `seen` (запит з адреси, який поле вже врахувало) і `sent` (власні запити, що ще не стали адресою). Останній відомий запит — кінець `sent`, а без нього `seen`.

- **Чому `sent`, а не лише останній запит.** Роутер міг уже застосувати «the», але React ще не відмалював, а поле тим часом відправило «the wire». Звірка з одним останнім значенням прийняла б «the» за чужу навігацію.
- **Чому не копіювати адресу.** Відповідь на «the» приходить, коли в полі вже «the wi». Якби поле просто копіювало адресу, воно стерло б набране. `sent` відрізняє власну навігацію від чужої (Back, посилання, попап).
- Звірка з адресою — під час рендеру (патерн «стан за попереднім значенням»), а не в ефекті: без кадру зі старим текстом. `seen` і `sent` — стан, а не ref: React Compiler не дозволяє читати ref у рендері.
- Таймер — в ефекті від `term` і останнього відомого запиту: чужа навігація чи `flush` скасовують його самі.
- **`commit`** — `navigate({ to: '/search', search: prev => ({ ...prev, query, page: undefined }), replace: true, resetScroll: false })`. `prev` береться в момент навігації, тож тип, обраний під час паузи, не губиться (2.6).
- **Blur** робить `flush`: клік по фільтру спершу знімає фокус з поля, запит стає адресою, і посилання фільтра додає тип уже до неї. Debounce до кліку не доживає.
- Кнопка «Clear search» у полі скасовує типову дію `mousedown` (саме вона переносить фокус): фокус не йде з поля, і `flush` не спрацьовує перед очищенням. Після очищення фокус ставиться в поле явно — на випадок натиску з клавіатури.
- Текст, набраний до гідратації, React лишає в полі, але подій про нього не дає (перевірено e2e): `SearchField` при монтуванні читає значення з DOM і передає власнику.

*Альтернатива:* `key={ query }` на полі — перемонтування з втратою фокуса на кожну паузу.

### D5. `SearchField` — форма

`src/components/search/SearchField.tsx`: `<form role="search" method="get" action={ localizeHref('/search') }>`, підпис, іконка, `<input name="query">`, «Clear search», підказка. Спільний для сторінки й попапа; стан — у власника.

- Без JS форма сама відкриває `/search`. Тип — `<input type="hidden" name="type">` (лише не `multi`), Adult — сам перемикач з атрибутом `form`. З JS `onSubmit` робить `preventDefault`.
- Без `required` і `minlength`: нативна підказка браузера дублювала б нашу, та ще й іншою мовою. Короткий запит без JS відкриває `/search` з підказкою під полем.
- `type="text"` з `enterKeyHint="search"`, а не `type="search"`: у Chromium Esc у непорожньому `search` спершу чистить поле й не закриває діалог, а WebKit малює власний хрестик.
- Підказка пов'язана з полем через `aria-describedby`.
- Рамка — `lamp` (дошки), фокус — глобальна біла обводка `:focus-visible`.

### D6. Adult — `<input type="checkbox" role="switch">`

Натиск — `navigate` (push) з `adult` і без `page`. Без JS його надсилає форма. Поки навігація триває, показане вибране користувачем: інакше перемикач «відскакував» би назад, доки вантажаться дані. Коли вона завершилася (проміс `navigate`), знову вирішує адреса — і після Back посеред завантаження теж.

*Альтернатива:* посилання, як у `SearchParamTabs`, — довелося б емулювати перемикач: роль, `aria-checked`, Space.

### D7. Таби: одні класи, два компоненти

- Сторінка — наявний `SearchParamTabs` (посилання).
- Попап — новий `src/components/ui/CountTabs.tsx`: кнопки з `aria-pressed`, необов'язковою кількістю й `disabled`.
- Класи групи й пункту виносяться з `SearchParamTabs` у `src/components/ui/tabClasses.ts`. Вигляд `SearchParamTabs` не змінюється.

### D8. Рядок попапа — `SearchRow`

Рядок — «як у фільмографії Person» (журнал). З `CreditRow` у `src/components/cards/RowFrame.tsx` виноситься спільне: класи посилання й картинка 44 × 66 (постер, фото або заглушка). `CreditRow` переходить на нього без змін вигляду. `SearchRow` додає підпис типу, рейтинг у `Badge` і `<Highlight>`.

`highlightParts(text, query)` — чиста функція: ділить назву на частини зі збігом і без, усі входження цілого запиту, без регістру (`giu`), зі спецсимволами, екранованими для RegExp. Частини рендеряться в `<mark>` без пробілів між ними, тож доступне ім'я не розривається. HTML з рядків не збирається.

### D9. Попап: `SearchTrigger` → `SearchDialog`

- **`SearchTrigger`** стоїть у `Header` замість `IconLink`: те саме посилання на `/search`, а після гідратації звичайний клік (`isPlainClick`) відкриває попап. `IconLink` отримує `onClick` і `aria-haspopup`.
- **Монтується лише відкритим:** `{ open ? <SearchDialog onClose={ … } /> : null }`. Тому кожне відкриття починається з порожнього стану, а тренди не запитуються, доки попапа немає.
- **Каркас — `Modal`**, `size: 'search'`: 680, відступ 96 згори, без лінії під шапкою, проміжок 16; mobile — на весь екран, без ручки й заокруглень. Шкала тексту доповнена `text-28` (заголовок панелі на mobile). Поле — у слоті `controls`, перше у фокусному порядку, тож `showModal()` сам ставить фокус на нього. Тіло прокручується, таби лишаються нерухомими.
- **Закриття переходом** — `router.subscribe('onBeforeNavigate', onClose)` в ефекті діалогу. Порівнювати адресу до й після не можна: «See all» на тій самій `/trending` її не змінює, а Back повернув би попап.
- У хедері лише `useQuery`, не `useSuspenseQuery`: помилка прев'ю — стан попапа, а не падіння shell.

### D10. Прев'ю — `useSearchPreview`

`useSearchPreview(term)` → `{ query, data, updating, failed, retry }`:

- `useDebouncedValue(term, 300)` (`src/lib/hooks/`);
- запит діє, лише коли `activeQuery` є і в поточного `term`, і в затриманого: стерте поле повертає тренди одразу, а не через 300 мс;
- `useQuery({ ...searchPreviewQueryOptions({ query, adult: false, locale }), enabled, placeholderData: keepPreviousData })`;
- **пастка:** вимкнений запит з `keepPreviousData` далі віддає попередні дані. Тому `data` — лише коли запит діє;
- `query` — запит, якому належить показане: під час оновлення — попередній, щоб виділення й «See all results for …» говорили про ті самі рядки;
- старі запити скасовує Query: `signal` уже передається в server fn.

Тренди — окремий `TrendingNow` зі своїм `useQuery(trendingQueryOptions({ time: 'day', type, page: 1, locale }))`: той самий запис кешу, що на `/trending` і головній. `multi` пошуку — це `all` трендів.

«Trending instead» під «No results» (`TrendingInstead`, рішення користувача 2026-12-18) бере той самий запис `all`, тож зазвичай нічого не запитує. Це лише підказка: поки трендів немає або вони впали, ряду немає — без скелетона й помилки.

### D11. Тексти

Нові ключі: `section_search_results`, `section_trending_now`, `section_trending_instead`, `status_nothing_found`, `status_nothing_found_description`, `status_search_start`, `status_search_start_description`, `status_no_results_for`, `label_search_min_length`, `action_see_all`, `action_see_all_results`. Невикористані досі `status_no_results` і `status_no_results_description` прибираються або замінюються ними. `placeholder_search` стає «Movies, TV shows, people» / «Фільми, телешоу, люди». Лапки — частина повідомлення: “…” в en, «…» в uk.

Запрошення на порожній сторінці — дошки `SearchStart` / `MobileSearchStart`: та сама панель, що й «Nothing found» (лупа 88, заголовок 48 / 28, текст 16 / 14), але без «Results for» над нею й без кнопки; від поля й фільтрів до панелі 40 / 20. Обидва стани рендерить один компонент панелі, кнопка — необов'язкова. Текст — з `text-balance`, щоб останнє слово не падало в окремий рядок.

- en: «Start your search» / «Enter a movie, TV show or person. At least 3 characters.»
- uk: «Почніть пошук» / «Введіть назву фільму, телешоу чи ім'я людини. Щонайменше 3 символи.»

### D12. Тести

- **Vitest:** чисті функції (`activeQuery`, `toText`, `highlightParts`), `useDebouncedValue`, `useSearchTerm` (фейкові таймери), компоненти, опції обох роутів за зразком `movies/index.test.ts`. Server fn у jsdom — `vi.mock('@/tmdb/search')` з частковою підміною, як у `Reviews.test.tsx`.
- **Мок e2e:** `scenario` отримує ще й `searchParams`: запити `zorro` і `xyzq` — порожня сторінка, `the` зі сторінкою від 50 — порожні результати за наявних трьох сторінок.
- **e2e** `tests/e2e/search.spec.ts`: адреса, історія, фокус, повільна відповідь, без JS, попап.

## Відхилення від дошок

1. **Фільтр типу — посилання, а не кнопки** — як на всіх списках (page-lists, Відхилення 1).
2. **Результати попапа — списки посилань, а не `role="listbox"`:** у listbox не може бути посилань, і без керування стрілками роль обіцяла б те, чого немає.
3. **Один короткий placeholder на всіх ширинах.** Довгий із desktop не вміщується в поле на 390, а повний текст є в підписі поля.
4. **Поле без `type="search"`** (D5).
5. **Підказка «Type at least 3 characters» є й на сторінці** — на дошках лише в попапі, але правило те саме.
6. **Кнопка пошуку хедера під відкритим попапом не стає «Close search»:** вона під `::backdrop` і недоступна.
7. **Підказка під полем — через 4, а не 1:** обводка фокуса (2 + 2), якої на дошках немає, зрізала б її.
8. **«Trending instead» — 4 записи на всіх ширинах:** на desktop-дошці їх 3, на mobile — 4.
9. **Неактивні таби — `text-text/75`, неактивний `disabled` — `dim`** — як у `SearchParamTabs` (page-lists, Відхилення 2).

## Risks / Trade-offs

- **[Короткі назви — «It», «Up», «Pi» — знайти не можна]** → так вимагають дошки (`minlength="3"` на сторінці й у попапі) і баг 2.4. Правило — одна константа `MIN_QUERY_LENGTH`; зміна зачепить її, тексти й spec.
- **[Прев'ю — три запити TMDB на паузу]** → debounce 300 мс, мінімум 3 символи, кеш 5 хв, скасування застарілих. Погоджено 2026-12-11.
- **[`replace` під час набору: Back із результатів веде повз `/search`]** → свідомо: це і є виправлення 2.2.
- **[Поле до гідратації]** → текст лишався в полі, але запит не йшов; виправлено читанням DOM при монтуванні (D4), e2e.
- **[WebKit не фокусує посилання кліком миші]** → після закриття попапа фокус повертається лише туди, де був. Так само поводяться інші модалки; spec вимагає повернення, коли кнопка мала фокус.
- **[`?query=1e3` або `?query=2.0` вручну стає іншим текстом]** → `JSON.parse` роутера втрачає запис числа ще до схеми. Стосується лише ручної адреси й форми без JS; посилання застосунку точні.
- **[Файл `search/index.tsx` підпадає під `paths` правил списків]** → нешкідливо: зайвий файл контексту.

## Що тут вчити

- **Server state у попапі: `enabled`, `placeholderData`, скасування.** Як один `useQuery` замінює `useEffect` + `fetch` + прапорці й чому застаріла відповідь не перетирає нову. Документація: [Disabling Queries](https://tanstack.com/query/latest/docs/framework/react/guides/disabling-queries), [Placeholder Query Data](https://tanstack.com/query/latest/docs/framework/react/guides/placeholder-query-data), [Query Cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation). Дивись D10.
- **`useQuery` чи `useSuspenseQuery`.** Сторінка чекає дані в `loader`, попап у shell — ні: над ним немає межі помилки. Дивись D3 і D9.
- **Вкладені роути й `<Outlet />`.** Що перемонтовується при зміні `loaderDeps`, а що лишається. Документація: [Outlets](https://tanstack.com/router/latest/docs/framework/react/guide/outlets), [Routing Concepts](https://tanstack.com/router/latest/docs/framework/react/routing/routing-concepts). Дивись D1.
- **Поле, яке водночас керує адресою і слухає її.** Чому «просто скопіювати проп у стан» губить набране. Документація: [Adjusting state when a prop changes](https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes). Дивись D4.
- **Події роутера.** Документація: [Router Events](https://tanstack.com/router/latest/docs/framework/react/guide/router-events). Дивись D9.
