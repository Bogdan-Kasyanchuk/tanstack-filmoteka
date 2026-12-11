## Context

Мотивацію див. у `proposal.md`, вимоги — у `specs/document-shell/spec.md`.

**Стан.** Порожній репозиторій з openspec.

**Звідки беремо:**
- `next-filmoteka` — `public/` (`og.png`, `robots.txt`) і `src/app/manifest.webmanifest`. Іконки — ні: їх зроблено з лого редизайну (дошка Main, канвас `1796824827-4f50`; плитка 40×40, р8, `#f5b301`, play-трикутник). Джерело — `public/favicon.svg`, растри (`favicon.ico`, `apple-touch-icon.png`, `icon-192/512`) відрендерено з нього Chromium'ом;
- `jackpot-sounds` — ESLint flat-конфіг, скіли `tailwind-format` і `specs-check`, скрипт `src/scripts/checkSpecsMerge.ts`;
- плейграунди користувача `~/Documents/Projects/tanstack` (мінімальний Start: `router.tsx`, `__root.tsx`, порядок Vite-плагінів) і `~/Documents/Projects/react-three-fiber` (React Compiler через `@rolldown/plugin-babel`).

**Дизайн.** Звірено з канвасом версії `1796818515-05fd`, дошки «UI kit» і «Projector light». Звідти беруться лише токени (кольори, шрифти, шкала тексту, радіуси). Компонентів у цій зміні немає.

**Версії на 2026-12-09** (`npm view`):

| Пакет | Версія |
|---|---|
| `@tanstack/react-start` | 1.170 |
| `@tanstack/react-router` | 1.171 |
| `vite` | 8.4 |
| `@vitejs/plugin-react` | 6.3 |
| `tailwindcss` | 4.3 |
| `vitest` | 5.1 |
| `@playwright/test` | 1.65 |
| `zod` | 4.6 |
| `@netlify/vite-plugin-tanstack-start` | 1.4 |
| `typescript` latest | 7.0 |
| `typescript-eslint` 8.75 | peer `typescript <6.1` |
| `eslint-plugin-import` | peer `eslint ≤9` |

## Goals / Non-Goals

**Goals:**
- Мінімальний, але «справжній» каркас: SSR-документ, тема, тести всіх рівнів, деплой. Кожна наступна зміна лише додає роути й модулі, а не переробляє основу.
- Конвенції з `config.yaml` перевіряються інструментами там, де це можливо: ESLint, `tsc`, скрипти `tailwind-format`.

**Non-Goals:**
- TanStack Query, server functions, TMDB — зміна 2.
- Paraglide, `/uk`, перемикач мови — зміна 3. Тут `lang="en"` зашитий, і це свідомо.
- Хедер, футер, UI-примітиви, сторінки 404/Error/Loading — зміна 4. Тут `/` — лише заглушка з заголовком і абзацом українською та англійською, щоб перевірити шрифти й кирилицю.
- CI (GitHub Actions). Перевірку дає локальний `yarn check` і `yarn test:e2e`, а з зміни 2 — ще й preview-деплой Netlify. CI — окремою зміною, якщо знадобиться.

## Decisions

### D1. Каркас збираємо вручну за документацією, а не генератором `create-start`
Генератор кладе демо-роути, Header, `styles.css` з чужою темою — це чистити довше, ніж написати 5 файлів. Плюс вручну видно, з чого складається Start.
Альтернатива: `yarn create @tanstack/start` у тимчасову теку, далі скопіювати потрібне. Можна зробити як довідку, у репо не комітити.

### D2. TypeScript `~6.0`, а не 7.x
typescript-eslint 8.75 має peer `typescript <6.1`. Для TS 7 потрібен `@typescript/native` 7.1-dev, а це нестабільно.
Переходимо на 7.x, коли typescript-eslint випустить підтримку стабільного 7.x. Це окрема маленька зміна.

### D3. ESLint 9 flat — порт `jackpot-sounds/eslint.config.mjs`
Там уже перенесені правила tarik02 (4 пробіли, пробіли в `{ }`/`[ ]`, порядок імпортів) на `@stylistic` + `eslint-plugin-import` + `typescript-eslint` з `projectService`.
- Прибираємо: `eslint-config-next/*`.
- Додаємо: `eslint-plugin-react`, `eslint-plugin-react-hooks` 7 (`recommended-latest`, у ньому правила React Compiler), `@tanstack/eslint-plugin-router`, `@tanstack/eslint-plugin-query`.
- Ігноруємо: `src/routeTree.gen.ts`.

ESLint 10 не беремо: `eslint-plugin-import` підтримує лише до 9.

### D4. React Compiler — як у плейграунді R3F
Як було в старому проекті: `@vitejs/plugin-react` 6 + `@rolldown/plugin-babel` з `reactCompilerPreset()`.

Порядок Vite-плагінів:
`tailwindcss()` → `tanstackStart()` → `viteReact()` → `babel({ presets: [reactCompilerPreset()] })` → `netlify()`

`tanstackStart` має стояти до `viteReact` — така вимога документації Start. `resolve.tsconfigPaths: true` дає аліас `@/*` → `src/*`.

### D5. Тема — один `@theme` у `src/styles/app.css`

Шкали Tailwind за замовчуванням скидаються (`--*: initial`) там, де дизайн має свою. Класи читаються як значення з дизайну (`text-14`, `rounded-12`, `bg-panel`).

| Група | Токени |
|---|---|
| Кольори | `bg #0b0b0f`, `surface #14141b`, `panel #16161d`, `raised #1c1c25`, `text #f4f4f6`, `muted #9a9aa8`, `dim #6b6b78`, `lamp #f5b301`, `lamp-ink #0b0b0f`, `beam #ffe2a0`, `adult #d6383e`. Прозорі рамки `white/6 … white/14` — стандартний модифікатор прозорості, токени не потрібні |
| Шрифти | `--font-sans: 'Manrope Variable', …`; `--font-display: 'Fira Sans Extra Condensed', …` |
| Текст | `--text-*: initial` і розміри з дизайну: 10, 12, 14, 16, 20, 24, 32, 36, 44, 48, 56, 72, 88, 120 → `text-10 … text-120` |
| Радіуси | `--radius-*: initial`; `8`, `12`, `16` + `full` |
| Брейкпоінти | `--breakpoint-*: initial`; `sm 480`, `md 768`, `lg 1024`, `xl 1320`, `xxl 1440` (як у старому проекті; ліміти галереї в журналі дизайну — 768/1024/1320) |
| Відступи | шкала Tailwind (крок 4 px) уже збігається з дизайном, не чіпаємо |

Ті самі числа брейкпоінтів експортуються з `src/lib/breakpoints.ts` (для `sizes` картинок у зміні 4). Тест звіряє TS-константи з CSS, щоб вони не розійшлися.

Базові стилі в `@layer base`: фон, колір тексту, `font-sans`, `color-scheme: dark`, видимий `:focus-visible` (біла обводка 2 + offset 2 — з UI kit).

Альтернатива: семантичні назви `text-sm/base/lg`. Відкинута: дизайн описаний пікселями, і переклад «14 → sm» — зайвий шар.

### D6. Шрифти — `@fontsource`, імпорт у CSS
- `@fontsource-variable/manrope` (вага 400–700 — одна змінна гарнітура);
- `@fontsource/fira-sans-extra-condensed/800.css` — лише вага 800: на всіх 48 дошках Fira має тільки 800 (перевірено 2026-12-09).

Обидва — з підмножинами `latin` і `cyrillic`.

Preload woff2 для LCP-шрифту (Fira 800 у hero) — у зміні 6, коли з'явиться hero. Тут ще не очевидно, який шрифт стоїть у першому екрані.

### D7. Env — zod-схема в серверному модулі, перевірка на старті
`src/env.server.ts` експортує `parseEnv()` і розібраний `env` (`TMDB_API_KEY: string.min(1)`, `APP_URL: url`). Розбір іде під час імпорту модуля.

Щоб сервер падав одразу, а не на першому запиті:
- прод: кастомний `src/server.ts` (`createServerEntry` з `@tanstack/react-start/server-entry`) першим імпортує `@/env.server` — функція не стартує без валідного env;
- dev: Vite вантажить server entry ліниво, на першому запиті. Тому плагін `validateEnvOnDevStart` у `vite.config.ts` (`apply: 'serve'`) імпортує модуль у `configureServer`. `.env` на той момент уже в `process.env` — його туди кладе плагін Start `load-env` (хук `configResolved`).

Захист від витоку в клієнт — суфікс `.server.ts`. Import protection у Start 1.170 за замовчуванням забороняє `**/*.server.*` у клієнтському оточенні: у build — помилка збірки, у dev — заглушка з попередженням. Перевірено: імпорт `@/env.server` у роут ламає `vite build`. Маркер `server-only` не потрібен.

Остаточний доказ — `tests/e2e/secrets.spec.ts`: збірка з `TMDB_API_KEY=__leak_probe__` і `--sourcemap`, пошук рядка в `dist/client/**` (сценарій зі spec).

**`APP_URL` → `head()` кореня.** `APP_URL` не секрет, але живе в серверному env. `head()` виконується не лише на сервері: при клієнтській навігації його кличе й браузер (`router-core/dist/esm/load-client.js`). Тому читати `env` чи `process.env` прямо в `head()` не можна. Шлях:

```
createServerFn → env.APP_URL  →  loader кореня  →  head({ loaderData })
```

Тіло server fn компілятор Start вирізає з клієнтського бандла разом з імпортом `@/env.server`; клієнт отримує значення як серіалізовані дані роуту. `staleTime: Infinity` на корені: значення не змінюється, повторні запити при навігації не потрібні. Підхід перевірено на чернетці (збірка, SSR, відсутність ключа в `dist/client`).

Альтернативи відкинуті:
- `createIsomorphicFn` (сервер — `env.APP_URL`, клієнт — `location.origin`): імпорт модуля з побічним ефектом у файлі, що йде в клієнт;
- `VITE_APP_URL` під час збірки: `APP_URL` виходить з валідованого серверного env, D7 і 8.2 довелося б переписати.

### D8. Заголовок і SEO — хелпер `seo()`
TanStack Router не має «title template», як Next. Тому `src/lib/seo.ts`:

```
seo({ appUrl?, title?, description?, image? }) → meta[]
```

- Завжди: `title` (`Filmoteka` або `Filmoteka | X`), `og:title`, `og:type` = `website`, `twitter:card`; з `description` — ще `description` і `og:description`.
- `og:image` — лише коли є `image` або `appUrl`: абсолютна `image` — як є; відносна — абсолютна через `appUrl`; без `image` — `appUrl` + `/og.png`.

Корінь кличе `seo({ appUrl })` з `loaderData` (D7) — так кожен документ має `og:image` за замовчуванням. Дочірні роути кличуть `seo({ title })` без `appUrl`: `head()` дочірнього роуту не бачить `loaderData` кореня, і він йому не потрібен. Router дедуплікує `meta` за `name`/`property`/`title`, тож дочірній роут перекриває `title`/`og:title`, а кореневий `og:image` лишається. Власні картинки сторінок (постери TMDB) — абсолютні, `appUrl` їм теж не потрібен. Поведінку підтверджує e2e на `/e2e-titled`.

`robots noindex, nofollow`, `charSet`, `viewport`, маніфест, іконки ставить корінь.

Альтернатива: кожен роут сам збирає meta. Відкинута: 19 копій однієї логіки — саме та дубляція, від якої тікаємо.

### D9. Тести
| Інструмент | Налаштування |
|---|---|
| Vitest | окремий `vitest.config.ts` без плагіна Start (тільки react + babel compiler + tsconfigPaths); `environment: 'jsdom'` для `*.test.tsx`, `node` — для `*.test.ts`; setup з `@testing-library/jest-dom` і MSW `setupServer` з `onUnhandledFrame: 'error'` (у MSW 3 так називається колишній `onUnhandledRequest`; обробників ще немає — готова точка для зміни 2) |
| Playwright | `tests/e2e/`; `webServer` — `yarn dev` на `:3000` (найпростіше, що піднімає SSR). Якщо локальна емуляція Netlify-плагіна в dev заважатиме — `vite build && vite preview`; вирішує задача 5.x на практиці |
| `yarn check` | `yarn lint && yarn typecheck && yarn test` (без e2e: він повільніший і йде окремо як `yarn test:e2e`) |

### D10. Netlify
`@netlify/vite-plugin-tanstack-start` у `vite.config.ts`; `netlify.toml`: `command = "yarn build"`, `publish = "dist/client"`.

У dev плагін емулює платформу Netlify. Емуляцію edge-функцій вимкнено (`dev.edgeFunctions.enabled: false`): вона запускає власний `deno` з прапорцем `--allow-scripts`, якого той не знає, і приблизно за 10 с після старту валить увесь `vite dev` (`Could not establish a connection to the Netlify Edge Functions local development server`). Edge-функцій у проекті немає. Тому `webServer` Playwright лишається на `yarn dev`, фолбек на `build + preview` не знадобився.

Створення сайту, прив'язка репозиторію й змінна `TMDB_API_KEY` в налаштуваннях — дії в обліковому записі користувача. У `tasks.md` вони окремим пунктом «👤 обліковий запис», який перенесено в зміну 2: сайт без робочих запитів до TMDB перевірив би лише половину.

### D11. Скіли й скрипт специфікацій
- `.claude/skills/tailwind-format/` (з `scripts/*.mjs`) — копія без змін. Адаптувати лише згадки Next у тексті, якщо вони вводять в оману.
- `.claude/skills/specs-check/` — копія.
- `checkSpecsMerge.ts` → `scripts/checkSpecsMerge.ts`, запуск `node scripts/checkSpecsMerge.ts`. Node 24 сам прибирає типи; якщо в скрипті є синтаксис, який стрипер не бере, — `tsx`.

## Що тут вчити

1. **Файловий роутинг.**
   - Як `src/routes/*.tsx` перетворюється на `src/routeTree.gen.ts`. Згенеруй, відкрий, подивись типи.
   - Чому `getRouter()` у `src/router.tsx` — функція: на сервері роутер створюється на кожен запит.
   - Навіщо `declare module '@tanstack/react-router' { interface Register … }`: так вмикається типобезпека `Link to`/`params` по всьому проекту.
   - Документація: Router → Guide → File-Based Routing; Start → Guide → Routing.
2. **Root route і документ.**
   - `shellComponent` (HTML-оболонка, рендериться завжди, навіть на помилці) vs `component`.
   - `<HeadContent />` збирає `head()` всіх активних роутів; `<Scripts />` підключає клієнтський бандл для гідратації.
   - `head()` ізоморфний: на першому запиті його рахує сервер, при клієнтській навігації — браузер. Тому серверне значення (`APP_URL`) приходить у нього даними роуту: `createServerFn` → `loader` → `head({ loaderData })`.
   - `staleTime` на роуті керує тим, чи перезапускати `loader` при навігації.
   - Документація: Start → Guide → Document Head Management; Start → Guide → Server Functions.
3. **Як Start рендерить.**
   - Запит → server entry (`src/server.ts`) → роутер на сервері → HTML-стрім → гідратація на клієнті.
   - Перевір руками: `curl localhost:3000/` проти «View Source» проти DevTools Elements.
4. **`head()` і злиття meta.**
   - Дочірній роут перекриває `title` кореня, а `og:image`, якого він не задає, лишається кореневим — дедуплікація за `name`/`property`.
   - Чим це відрізняється від Next Metadata API, яким ти користувався в старому проекті.
5. **Vite-плагіни Start.**
   - Що робить `tanstackStart()` (роутинг, серверні функції, SSR-збірка).
   - Чому порядок плагінів важливий.
   - Як CSS підключається через `?url`-імпорт у `head().links`.

## Risks / Trade-offs

- **Випадковий імпорт `env.server.ts` у клієнтський код** → ключ у браузері. Знято: import protection Start забороняє `**/*.server.*` на клієнті (перевірено — збірка падає), а `secrets.spec.ts` шукає ключ у `dist/client`.
- **Netlify-плагін змінює dev-сервер** (емуляція функцій), і Playwright `webServer` може повестися несподівано → сталося з емуляцією edge-функцій; знято вимкненням (D10), `webServer` лишився на `yarn dev`.
- **Скидання шкал Tailwind (`--text-*: initial`)** ламає класи на кшталт `text-sm` з чужих прикладів у документації → це свідомо. ESLint не ловить невідомі класи; ловить рев'ю і скрипт `scan_values.mjs` зі скіла `tailwind-format`.
- **React Compiler + `@rolldown/plugin-babel` у ланцюжку Start** — комбінація, ще не перевірена в цих проектах (плейграунд R3F — без Start) → перевірено в задачі 2.2: клієнтський чанк `Index` скомпільований (`_c()` з `react/compiler-runtime`), конфлікту немає.
- **TS 6 замість 7** → повільніший `tsc` на великому проекті. На наших розмірах неважливо.

## Migration Plan

Нічого не мігрує: репозиторій порожній.

Деплой:
1. Перший preview-деплой — у зміні 2 `tmdb-data-layer`.
2. Production — гілка `main` на Netlify.

Відкат — revert коміту.
