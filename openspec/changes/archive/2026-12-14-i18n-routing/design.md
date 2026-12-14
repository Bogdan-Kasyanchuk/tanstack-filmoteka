## Context

Мотивація — `proposal.md`. Вимоги — `specs/i18n/spec.md`, `specs/document-shell/spec.md`.

**Стан після `tmdb-data-layer`:**
- `src/lib/locale.ts` — `LOCALES = ['en', 'uk']`, `Locale`, `tmdbLanguage()`. Коментар обіцяє: набір мов перейде до Paraglide, а тест звірить, що він той самий.
- Мова — явний параметр кожної операції TMDB і частина ключа Query. Server fn беруть мову зі свого входу, а не з контексту запиту, і так лишиться.
- `__root.tsx` — `<html lang="en">` зашитий, `seo({ appUrl })` без `og:url`.
- `src/routes/index.tsx` — `mediaListQueryOptions({ …, locale: 'en' })` на рівні модуля.
- Дати у view model — рядки `YYYY-MM-DD`, ISO-дата-час у відео й відгуках. Форматування відкладене сюди.

**Звідки беремо (`next-filmoteka`, read-only):**
- `services/i18n/routing.ts` — `localePrefix: 'as-needed'`, `localeDetection: false`, `localeCookie: false`;
- `messages/{en,uk}.json` — 151 повідомлення з хеш-ключами `useExtracted`. Параметри: `character`, `count`, `job`, `name`, `season`, `title` та ін. Три плюрали (`votes`, `seasons`, `episodes`), в uk — `one/few/many/other`. Дублів значень немає;
- `hooks/useTmdbLabels.ts` — 4 словники: відділи, типи шоу, епізодів, відео;
- `services/i18n/request.ts` — `timeZone: 'Europe/Kyiv'`, валюта USD;
- `utils/generateMetaTags.ts` — `og:url` через `getPathname({ locale, href })`;
- `Header/components/SwitchLocale.tsx` — кнопка, `router.replace` з `window.location.search` (баг 9.1).

**Канвас `1796996668-ae8f`** (до задачі 1.1):
- **Журнал:** загальний рядок — «Пошук/мова: 40×40, р8, «EN»»; новіший запис «Типографіка (3.12)» — «усі кнопки 40 (хедер, соц, пагінація) — 12».
- **Дошки:** перемикач є на 36 дошках, скрізь однаковий: `<button aria-label="Language switcher: English">EN</button>`, 40×40, `border: 1px solid rgba(255,255,255,.1)`, `background: rgba(255,255,255,.08)`, `color: #e8e8ec`, `font: 700 14px Manrope`, радіус 12. Радіус 12 збігається з новішим записом журналу, тож «р8» застарів.

**Канвас `1797238956-c4c3`** (після задачі 1.1, 2026-12-14) — звірено з ним:
- на всіх 36 дошках перемикач — `<a href hreflang="uk" lang="uk" aria-label="UK — Українська">UK</a>`, вигляд той самий, радіус 12; стани hover/active — `header a[hreflang]`;
- у журналі нотатка «МОВА (14.12, i18n-routing; баг 9.1)».

**Канвас `1797239412-e143`** (2026-12-14): у загальному рядку журналу «р8, «EN»» замінено на «р12; мова — цільова», тож журнал більше не суперечить сам собі.

**Paraglide JS** (перевірено в пакеті `3.5.1`, `npm pack` 2026-12-11; приклад TanStack `examples/react/start-i18n-paraglide` — на `^2.4.0`):
- Вбудований URL-патерн за замовчуванням: основна мова без префікса, решта — `/<locale>`. Регістр префікса не важливий. Саме наш випадок, `urlPatterns` не потрібні.
- `paraglideMiddleware(request, resolve)`:
  - кладе мову запиту в `AsyncLocalStorage`, тож `getLocale()` на сервері — мова цього запиту;
  - на запит документа (`Sec-Fetch-Dest: document`) з неканонічною адресою відповідає `307` на канонічну;
  - додає `Vary` лише для стратегій `cookie` і `preferredLanguage`.
- `setLocale()` за замовчуванням робить повну навігацію документа.
- `localizeHref(href, { locale })` і `deLocalizeHref` — для посилань.
- Різниця з 2.x, яка нас зачіпає:
  - у Vite `outputStructure` за замовчуванням тепер `virtual-modules` — файлів на диску немає;
  - `emitTsDeclarations` для плагіна — `false`;
  - `additionalFiles` прибрано.
- Повідомлення можуть приймати `{ locale }` другим аргументом: `m.x({}, { locale: 'uk' })`.

**Роутер 1.171:**
- `createRouter({ rewrite: { input, output } })`;
- `ParsedLocation.publicHref` — адреса з префіксом (позначена `@private`);
- `head({ matches })` отримує матчі з `pathname` і `search`;
- `defaultStringifySearch` експортується.

**`Intl` у Node 24 (перевірено):**

| Що | en | uk |
|---|---|---|
| дата `2026-07-15`, `dateStyle: 'long'`, `timeZone: 'UTC'` | July 15, 2026 | 15 липня 2026 р. |
| `Intl.DurationFormat`, `narrow` | 2h 37m | «2г і 37х» — непридатно |
| валюта USD | $63,000,000 | 63 000 000 $ (з `narrowSymbol`) |
| категорії `Intl.PluralRules` | `one, other` | `one, few, many, other` |

## Goals / Non-Goals

**Goals:**
- Сторінкові зміни 4–11 беруть мову з `getLocale()`, тексти з `m.*`, форматування з `src/lib/format.ts`. Власних рішень щодо мови вони не вигадують.
- Кожен сценарій spec має тест:
  - Vitest — форматери, підписи, повідомлення, `seo`, перемикач (RTL);
  - Playwright — маршрути, канонізація, `lang`, `og:url`, перемикач без JS.

**Non-Goals:**
- **Хедер, 404/Error з перекладеним текстом, навігація** — зміна 4. Тут лише `lang` документа і перемикач на заглушці.
- **Переклад посад crew (`job`).** TMDB має ~400 посад, старий проект їх не перекладав, а дошки показують посади дрібним текстом під ім'ям. Відділи перекладаються. Якщо дизайн попросить — окремий словник найчастіших посад, адитивно.
- **`hreflang`-альтернативи, `canonical`.** Сайт закритий від індексації (як і в старому `generateMetaTags`).
- **Перекладені шляхи** (`/uk/filmy`). Шляхи однакові в обох мовах, як у старому.
- **Пер-мовні збірки** (`experimentalPerLocaleBuild`) — не потрібні при двох мовах і 151 повідомленні.

## Decisions

### D1. Paraglide 3.5, мова лише з URL

`paraglideVitePlugin`:
- `strategy: ['url', 'baseLocale']`;
- вбудований URL-патерн (без `urlPatterns`);
- `trailingSlash: 'never'`;
- `outputStructure: 'message-modules'`, а для dev-сервера — `'locale-modules'` (`vite.config.ts`);
- `emitTsDeclarations: true`;
- `outdir: './src/paraglide'`.

Чому:
- **`url` + `baseLocale`, без `cookie` і `preferredLanguage`** — паритет зі старим (`localeDetection: false`, `localeCookie: false`). Головне: без них middleware не додає `Vary: Cookie, Accept-Language`, тож CDN Netlify кешує документ за адресою (D10 `tmdb-data-layer`). Мова з `Accept-Language` дробила б кеш і давала б двом людям різні сторінки за однією адресою.
- **`trailingSlash: 'never'`** — інакше `localizeHref('/', { locale: 'uk' })` дає `/uk/`. Те саме правило в TanStack Router за замовчуванням, тож обидві сторони згодні щодо канонічної адреси.
- **`message-modules` + `emitTsDeclarations`** — файли на диску з `.d.ts`. `tsc --noEmit`, ESLint з type-checked правилами й Vitest бачать типізовані `m.*` без запущеного Vite. Вбудований у 3.x `virtual-modules` живе лише всередині Vite.
- **`locale-modules` для `vite dev`** (рішення користувача 2026-12-14). З `message-modules` браузер у dev вантажив кожне повідомлення окремим модулем — 160 з 325 запитів на `/`. Тепер у dev 6 модулів Paraglide (173 запити). Збірка лишає модулі на повідомлення: бандлер вирізає невживані (клієнт — 3 файли, «Режисури» в ньому немає). Обидві розкладки — файли з `.d.ts`, тож tsc і ESLint їх бачать; яка саме розкладка зараз лежить у `src/paraglide`, залежить від того, хто компілював останнім (dev чи `yarn i18n:compile`), — на роботу це не впливає.
  - WebKit у e2e на холодному dev-сервері пише в консоль «Importing a module script failed»: короткі тести закривають сторінку, поки клієнтські модулі ще трансформуються. З кількістю модулів це не пов'язано (з `locale-modules` так само), на теплому сервері — 0, тести зелені, production не зачеплено.
- **3.5 замість 2.x з прикладу TanStack.** 3.0 ламає лише те, чого ми не вживаємо (`additionalFiles`, `experimentalMiddlewareLocaleSplitting`) і дефолти, які ми задаємо явно. Брати 2.x — одразу заплановане оновлення.

Опції в одному місці — `paraglide.options.ts` у корені. Його імпортують:
- `vite.config.ts` — плагін **перед** `tanstackStart()`, як у прикладі;
- `vitest.config.ts` — плагін, щоб правка `messages/*.json` перекомпілювала тести;
- `scripts/compile-messages.ts` — `compile(options)` для `postinstall` і `check`.

Згенерована `src/paraglide/` не йде в git (`.gitignore`, який Paraglide кладе в неї сам) і в ESLint (`globalIgnores`).

Альтернатива: `next-intl`-подібний runtime (`use-intl`, i18next). Відкинута рішенням master plan — Paraglide погоджено.

### D2. Межа: middleware на сервері, `rewrite` у роутері

```
запит /uk/movies?type=popular
  └─ src/server.ts: paraglideMiddleware(request, () => handler.fetch(request))
       ├─ неканонічна адреса документа → 307 (D3)
       ├─ AsyncLocalStorage: locale = 'uk'
       └─ Start → router: rewrite.input = deLocalizeUrl → /movies?type=popular
                          rewrite.output = localizeUrl  → <Link to="/movies"> = /uk/movies
```

- **`src/server.ts`.** `createServerEntry({ fetch: request => paraglideMiddleware(request, () => handler.fetch(request)) })`. Імпорт `@/env.server` лишається першим. Хендлеру передаємо оригінальний `request`, як у прикладі TanStack. Зняття префікса — справа `rewrite.input`, інакше префікс зняли б двічі.
- **`src/router.tsx`.** `rewrite: { input: ({ url }) => deLocalizeUrl(url), output: ({ url }) => localizeUrl(url) }`. Роути лишаються канонічними, без `$locale`-сегмента. `<Link to="/movies">` на uk-сторінці стає `/uk/movies` (сценарій Links stay in the current language).
- **Server fn.** Клієнт кличе їх на `/_serverFn/...` без префікса, тож `getLocale()` усередині handler'а дає `en`. Тому мова лишається явним входом операцій (D6 `tmdb-data-layer`), а `x.server.ts` ніколи не кличе `getLocale()`. Правило — в `CLAUDE.md`.
- **Мова в роутах.**
  - `loader` і компонент кличуть `getLocale()` у момент виклику.
  - Ніколи на рівні модуля: на сервері модуль спільний для всіх запитів, і перший запит «заморозив» би мову для всіх.
  - `src/routes/index.tsx` переходить на фабрику `popularMovies(locale)` усередині `loader` і компонента.
  - У `loaderDeps` мова не потрібна. Вона змінюється лише разом із документом (D4), а в ключі Query вона вже є.

Альтернатива: роут `/{-$locale}` (опційний сегмент) і мова з `params`. Відкинута:
- кожен `<Link>` мав би передавати `params.locale`;
- кожен роут — тягнути сегмент;
- канонізацію (`/en` → `/`, регістр) довелося б писати самим.

### D3. Канонізація адрес

Робить сам middleware (`shouldRedirect`):
- `/en/x` → `/x`;
- `/UK/x` → `/uk/x`;
- `/uk/` → `/uk`.

Відповідь — `307` зі збереженими search params.

Перенаправляє лише запит документа (`Sec-Fetch-Dest: document`): браузерна навігація, Playwright `page.goto`. `curl` без цього заголовка отримує сторінку за неканонічною адресою без редиректу. Для закритого від індексації сайту дубль адреси не шкодить, а кешується вона окремим записом. e2e перевіряє редиректи через `page.goto`.

`/de/x` — не мова, тож це англійський шлях `/de/x` → 404 роутера.

### D4. Перемикач — посилання на документ

Рішення користувача 2026-12-11.

- **Розмітка.** `<a href={localizeHref(location.href, { locale: target })} hreflang={target} lang={target}>`.
  - `location` — з `useLocation()`: внутрішня адреса без префікса, з search params.
  - `target` — друга мова з `locales`.
  - Звичайний `<a>`, не `<Link>`. Роутер не перехоплює його, тож браузер вантажить новий документ: SSR цільовою мовою, свіжий `<html lang>`, порожній кеш Query.
  - Працює без JS, бо `href` готовий уже в SSR.
- **Текст і ім'я (9.1, WCAG 2.5.3 Label in Name).**
  - Видимий текст — код цільової мови великими літерами: `UK` / `EN`.
  - Доступне ім'я — «UK — Українська». Назва мови береться з повідомлення цільовою мовою: `m.language_name({}, { locale: target })`. Українська сторінка каже «EN — English», а не «EN — Англійська», бо людина, якій потрібна англійська, шукає «English».
  - Ім'я починається з видимого тексту, тож голосове керування «click UK» працює.
- **Вигляд — з журналу:**
  - `inline-flex size-10 items-center justify-center rounded-12 border border-white/10 bg-white/8 text-14 font-bold` (радіус 12 — як в усіх кнопок 40 хедера, запис журналу 3.12; дошки теж 12);
  - `size-10` = 40px: шкала відступів у `@theme` стандартна (крок 0.25rem), на відміну від `text-*` і `rounded-*`, які названо в пікселях. `size-40` дало б 160px;
  - `inline-flex items-center justify-center` — без них `<a>` рядковий: розмір не застосовується, а текст стоїть у лівому верхньому куті (на дошці — `display: inline-flex` з центруванням);
  - стани hover/active/focus з журналу (.16 / .22 / біла обводка 2 +2) — разом із примітивами кнопок у зміні 4, коли перемикач переїде в хедер;
  - колір `#e8e8ec` — найближчий токен `text` (`#f4f4f6`); різницю в 4 % яскравості свідомо не вводимо окремим токеном.
- **Де живе.** `src/components/LocaleSwitcher.tsx`. Тимчасово стоїть на заглушці `/`, у зміні 4 переїде в хедер.
- **Відхилення від дошок:** цільова мова замість поточної, `<a>` замість `<button>`. Дошки оновлюються під це (задача 1.1), тож після неї відхилення немає.

Альтернатива: клієнтська навігація, як у старому `router.replace`. Відкинута:
- `rewrite.output` локалізує поточною мовою, і її треба обходити;
- рантайм Paraglide у браузері тримає мову з URL, а `<html lang>` — з SSR, і обидва довелося б синхронізувати вручну;
- кеш Query першої мови лишався б у пам'яті без потреби.

### D5. Повідомлення: змістовні ключі, формат inlang

- **Файли.**
  - `project.inlang/settings.json`: `baseLocale: 'en'`, `locales: ['en', 'uk']`, модуль `@inlang/plugin-message-format@4`, `pathPattern: './messages/{locale}.json'`.
  - `m-function-matcher` (підсвітка в IDE для Sherlock) не беремо.
- **Ключі.** `snake_case` з префіксом області:

  | Префікс | Приклад | Що |
  |---|---|---|
  | `nav_` | `nav_movies` | пункти меню |
  | `page_` | `page_movies_title`, `page_movies_description` | назви й описи сторінок для `head()` |
  | `section_` | `section_trending_today` | заголовки секцій |
  | `field_` | `field_budget` | підписи фактів («Budget:») |
  | `action_` | `action_load_more` | кнопки й посилання |
  | `a11y_` | `a11y_next_page` | доступні імена |
  | `department_`, `show_type_`, `episode_type_`, `video_type_` | `department_directing` | підписи TMDB (D7) |
  | `count_` | `count_votes` | плюрали |
  | `status_` | `status_loading` | стани |

  Таблицю «старий хеш → новий ключ» 🤖 складає під час перенесення (задача 4.2) і кладе в коментар коміту, а не в репо.
- **Плюрали** — варіанти inlang:

  ```json
  "count_votes": [{
    "declarations": ["input count", "local countPlural = count: plural", "local countText = count: number"],
    "selectors": ["countPlural"],
    "match": {
      "countPlural=one": "{countText} голос",
      "countPlural=few": "{countText} голоси",
      "countPlural=many": "{countText} голосів",
      "countPlural=other": "{countText} голосу"
    }
  }]
  ```

  Відмінність від старого: повідомлення містить і число, відформатоване мовою сторінки («31 245 голосів»). У старому число друкувалося окремо від слова, і форма та формат числа могли розійтися.
- **Нові повідомлення цієї зміни:**
  - `language_name` («English» / «Українська»);
  - `runtime_hours_minutes`, `runtime_minutes` (D6);
  - тексти заглушки `/`.
- **Перевірка повноти** (сценарій Complete translations) — `src/lib/messages.test.ts` читає обидва JSON:
  - однакові ключі;
  - жодного порожнього значення;
  - однакові `input`-параметри в кожного ключа;
  - у `count_*` для uk є всі чотири категорії.
- **Наявність старих текстів** — разова звірка при перенесенні (задача 4.2): кожне старе en-значення є серед нових. Постійним тестом не робимо, бо старий проект поза репо.

Альтернатива: ICU MessageFormat 1 через `@inlang/plugin-icu1` — старі рядки без змін. Відкинута: плагін за замовчуванням тестує TanStack у своєму e2e. Плюралів лише три, тож переписати їх у варіанти дешевше, ніж нести додатковий плагін.

### D6. Форматування — `src/lib/format.ts`

Чисті функції `(value, locale) → string | null`. `null` на вході — `null` на виході: сторінка не показує поле (5.1 закрито на рівні даних, тут — не зламати).

| Функція | Вхід | Як |
|---|---|---|
| `formatDate` | `YYYY-MM-DD` | `Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' })` над `Date.UTC(y, m - 1, d)` |
| `formatYear` | `YYYY-MM-DD` | перші 4 символи (рік — не локалізований текст) |
| `formatDateTime` | ISO дата-час | `dateStyle: 'long'`, `timeZone: 'Europe/Kyiv'` (як `PARAMETERS.ZONE` старого) |
| `formatRuntime` | хвилини | `m.runtime_hours_minutes({ hours, minutes }, { locale })` або `m.runtime_minutes`: «2h 37m» / «2 год 37 хв» |
| `formatMoney` | ціле USD | `style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0` |
| `formatNumber` | число | `Intl.NumberFormat(locale)` |
| `formatScore` | 0–10 | одна цифра після коми: «8.4» / «8,4» |

Чому так:
- **Дата без часу — у `UTC`.** `Date.UTC` + `timeZone: 'UTC'` не залежить від поясу сервера чи браузера, тож 15 липня лишається 15-м і в Лос-Анджелесі (сценарій Date does not shift), і сервер з браузером дають однаковий рядок для гідратації.
- **Дата-час — фіксований пояс.** Пояс браузера дав би на сервері (UTC на Netlify) й у клієнті різні дні біля півночі, тобто hydration mismatch.
- **Тривалість — повідомленнями, а не `Intl.DurationFormat`.** Для uk `narrow` дає «2г і 37х», а `short` — «2 год і 37 хв» з «і», якого немає в дизайні («2h 37m»).
- **Без копійок.** Старий `currency-precise` давав «$63,000,000.00». Бюджети TMDB — цілі.
- `Intl`-об'єкти кешуються в `Map` за `locale + опції`, як в `intl.server.ts`. Створення `DateTimeFormat` — дорога операція, а карток на сторінці 20+.
- Ізоморфний модуль у `src/lib/`: компоненти рендеряться і на сервері, і в браузері.

`src/tmdb/intl.server.ts` (назви країн і мов) лишається на сервері, у view model: це дані, а не форматування.

### D7. Підписи значень TMDB — `src/lib/tmdbLabels.ts`

Заміна хука `useTmdbLabels`:

```ts
departmentLabel(value: string, locale?: Locale): string
showTypeLabel(...)
episodeTypeLabel(...)
videoTypeLabel(...)
```

- Усередині — `Record<string, (inputs, options) => string>` зі значення TMDB на функцію `m.*`. Немає в словнику — повертається `value` як є.
- **Не хук.** Повідомлення Paraglide — звичайні функції без контексту React. Хук був потрібен лише `next-intl`. Функцію можна кликати в `loader`, `head()` чи тесті.
- **`locale` необов'язковий:**
  - без нього — `getLocale()`, тобто мова поточного запиту чи сторінки;
  - тести передають його явно й не залежать від URL.

### D8. Документ: `lang`, `og:url`, `og:locale`

- **`<html lang={getLocale()}>`** у `shellComponent`. Shell рендериться й на помилках та 404 усередині того самого middleware, тож `lang` правильний і там (6.3, частина).
- **`og:locale`** — `ogLocale(locale)` у `src/lib/locale.ts` (`en_US` / `uk_UA`), поруч із `tmdbLanguage()`.
- **`og:url`** — у кореневому `head({ matches, loaderData })`:
  1. Береться останній матч: внутрішній `pathname` + `defaultStringifySearch(search)` — той самий серіалізатор, що пише search params в URL.
  2. Далі `localizeHref(path, { locale: getLocale() })`.
  3. Префікс — `appUrl` з `loaderData`.

  `head()` кореня перераховується на кожній навігації, тож `og:url` іде за сторінкою (сценарій Preview URL follows client navigation). Дочірні роути `og:url` не задають, щоб у `<head>` був рівно один.
- **`seo()`** отримує `url?` і `locale?` → `og:url`, `og:locale`. Шаблон заголовка без змін.

Альтернатива: `location.publicHref` з `beforeLoad` кореня. Відкинута: поле позначене `@private`, а матчі — публічний API `head()`.

### D9. Мова в тестах

- **Node-тести** (`format`, `tmdbLabels`, `messages`) передають `locale` явно.
- **RTL-тест перемикача.**
  - Хелпер `renderAtUrl(ui, url)` у `tests/unit/router.tsx`:
    - ставить `window.history.replaceState(null, '', url)` — стратегія `url` Paraglide в jsdom читає `window.location`;
    - монтує компонент у роутер з `createMemoryHistory({ initialEntries: [deLocalizeHref(url)] })` і тим самим `rewrite`.
  - Хелпер пише 🤖 разом із червоним тестом, щоб 👤 задача була про перемикач, а не про обв'язку тестів.
- **e2e** — `tests/e2e/i18n.spec.ts`:
  - маршрути, редиректи, `Accept-Language`;
  - перемикач з JS і без;
  - `og:url`;
  - заглушка `/uk` з українськими назвами з фікстури `movie/popular.uk`.

### D10. Скрипти й перевірки

- `package.json`:
  - `"i18n:compile": "node scripts/compile-messages.ts"`;
  - `postinstall` → `yarn i18n:compile`;
  - `check` починається з `yarn i18n:compile`.

  Так `tsc` і ESLint на чистому checkout бачать `src/paraglide`. Під час `yarn dev` та `yarn test:watch` компілює плагін.
- `scripts/check-deploy.ts`:
  - `/uk` має `lang="uk"`;
  - `/en` → `307` на `/` з `Sec-Fetch-Dest: document`.

## Що тут вчити

1. **`rewrite` роутера як межа мови (D2).**
   - Роутер знає лише канонічні шляхи, а URL у браузері — з префіксом.
   - Порівняй `useLocation().href` і `window.location.href` на `/uk?page=2`.
   - Подивись, що `<Link to="/">` рендерить на `/uk`.
   - Документація: Router → Guide → URL Rewrites; приклад `examples/react/start-i18n-paraglide`.
2. **Мова запиту на сервері — `AsyncLocalStorage` (D2).**
   - Чому `getLocale()` на рівні модуля — баг, який видно лише під паралельними запитами.
   - Чому server fn отримують мову входом, а не з контексту.
   - Документація: Paraglide → Server Side Rendering, Middleware; Node → `AsyncLocalStorage`.
3. **Компільовані повідомлення.**
   - `m.section_trending_today()` — звичайна функція.
   - Відкрий `src/paraglide/messages/` і подивись, у що компілюється плюрал.
   - Перейменуй ключ у JSON — `tsc` впаде там, де його вживали.
   - Документація: Paraglide → Basics, Variants (Pluralization).
4. **`Intl` і гідратація (D6).**
   - Чому `new Date('2026-07-15')` у Лос-Анджелесі — 14 липня.
   - Чому дата-час форматується у фіксованому поясі.
   - Як hydration mismatch виглядає в консолі, якщо прибрати `timeZone`.
   - Документація: MDN → `Intl.DateTimeFormat` (`timeZone`), `Intl.PluralRules`; React → hydrateRoot (Handling different client and server content).
5. **Доступне ім'я (D4).**
   - Як читач екрана оголошує `<a lang="uk">`.
   - Чому `aria-label`, що не містить видимого тексту, ламає голосове керування.
   - Перевір у DevTools → Accessibility → Computed Name.
   - Документація: WCAG 2.5.3 Label in Name; MDN → `hreflang`.
6. **Документна навігація vs клієнтська.**
   - Коли повне завантаження — правильний вибір: стан, що залежить від мови, скидається разом із документом.
   - Подивись у Network: перемикач дає `document`-запит, а `<Link>` — лише server fn.

## Risks / Trade-offs

- **[Paraglide 3.x молодший за приклад TanStack на 2.x]** → API, яке ми вживаємо (`paraglideMiddleware`, `localizeUrl`/`deLocalizeUrl`, `localizeHref`, `getLocale`, плагін), у 3.x не змінювалося (changelog 3.0–3.5.1). Перша задача ставить пакет і проганяє наскрізний смоук (`/uk` → `lang="uk"`) до перенесення повідомлень. Якщо не злетить — відкат на `^2.4` з тими самими опціями.
- **[Компіляція тягне модуль `plugin-message-format` з jsdelivr]** → inlang кешує модулі в `project.inlang/cache/`. Netlify-збірка й CI мають мережу. Якщо CDN недоступний, збірка падає явно, а не тихо без перекладів.
- **[`Intl` браузера й Node можуть різнитися версією CLDR (пробіли, скорочення)]** → гідратація поскаржиться на текст:
  - формати, найчутливіші до версії (тривалість), ідуть через повідомлення;
  - дати й валюта — у стабільних стилях;
  - e2e у chromium і webkit на заглушці перевіряє, що в консолі немає hydration-помилок.

  Якщо трапиться — форматувати проблемне поле на сервері в view model.
- **[Редирект лише для `Sec-Fetch-Dest: document`]** → `curl` і старі клієнти бачать неканонічну адресу без редиректу. Свідомо: сайт не індексується, а API-запити не повинні отримувати 307.
- **[`og:url` збирається з внутрішнього шляху матчу]** → якщо роутер серіалізує search інакше, ніж `defaultStringifySearch`, адреса розійдеться з реальною. e2e порівнює `og:url` з `page.url()` на `/uk?page=2` і після клієнтської навігації.
- **[Перемикач перезавантажує сторінку]** → прийнятно. Мову перемикають рідко, CDN віддає документ швидко. Плюс — немає розсинхрону, який був би головним джерелом багів.
- **[Хеш-ключі старого проекту зникають]** → прямої відповідності «старий файл → новий» у репо немає. Звірка при перенесенні (задача 4.2) гарантує, що жоден текст не втрачено.

## Migration Plan

Сайт ще не має uk-адрес, тож нічого не мігрує. Перший деплой після зміни:
1. Netlify build ставить залежності: `postinstall` компілює повідомлення, `vite build` — теж.
2. `node scripts/check-deploy.ts <url>` — нові перевірки D10 разом зі старими.
3. Змінні оточення не змінюються.

Відкат — revert коміту. CDN-кеш `/uk/*` протухне сам (s-maxage з D10 `tmdb-data-layer`).

## Open Questions

- Порядок мов у перемикачі, якщо колись буде третя мова (тоді вже не перемикач, а меню). Зараз мови дві, перемикач — пара.
