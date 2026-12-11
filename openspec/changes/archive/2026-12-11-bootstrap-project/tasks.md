## 1. Пакети й конфіги

- [x] 1.1 🤖 Yarn 4: `.yarnrc.yml` як у старому проекті (`nodeLinker: node-modules`); `package.json` з `"type": "module"`, `packageManager`, `engines.node >=24`; перевірка — `yarn --version` дає 4.x, `yarn install` проходить
- [x] 1.2 🤖 Runtime-залежності з `design.md` (Start, Router, React 19, zod, clsx, tailwind-merge, шрифти) і dev-залежності (Vite 8, plugin-react 6, `@rolldown/plugin-babel`, compiler, Tailwind 4, `typescript@~6.0`, Netlify-плагін); перевірка — `yarn install` без peer-попереджень про typescript/eslint
- [x] 1.3 🤖 `tsconfig.json`: strict, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `moduleResolution: bundler`, `paths` `@/*` → `src/*`, `types: ['vite/client']`; перевірка — `yarn typecheck` (поки на порожньому `src`) проходить
- [x] 1.4 🤖 `vite.config.ts` з порядком плагінів D4 і `resolve.tsconfigPaths`; перевірка — `yarn dev` стартує без помилок конфігу

## 2. Мінімальний роутер і перший SSR

- [x] 2.1 🤖 `src/router.tsx` (`getRouter()` + `Register`) і тимчасовий `src/routes/__root.tsx` з голим `shellComponent` (`<html><head><HeadContent/></head><body>{children}<Scripts/></body></html>`), `src/routes/index.tsx` — заглушка з `<h1>` і двома абзацами (en + uk), щоб перевірити шрифти й кирилицю; перевірка — `curl -s localhost:3000/` повертає HTML з текстом заглушки
- [x] 2.2 🤖 Переконатися, що React Compiler працює в ланцюжку Start; перевірка — у React DevTools компонент `Index` позначений «Memo ✨». Якщо ні — записати у «Відкриті питання» master plan'у й вимкнути babel-плагін

## 3. Тема й шрифти

- [x] 3.1 🤖 `src/styles/app.css`: `@import 'tailwindcss'`, імпорти `@fontsource-variable/manrope` і `@fontsource/fira-sans-extra-condensed/800.css`, `@theme` за таблицею D5, `@layer base` (фон, текст, `font-sans`, `color-scheme: dark`, `:focus-visible`); підключення через `?url` у `head().links` кореня; перевірка — на `/` фон `#0b0b0f`, `<h1>` — Fira 800, абзаци — Manrope (DevTools → Computed → Rendered Fonts), кирилиця без системного фолбеку
- [x] 3.2 🤖 `src/lib/breakpoints.ts` + тест, який читає `app.css` і звіряє числа `--breakpoint-*` з константами; перевірка — `yarn test` зелений, а зміна числа в одному місці робить його червоним
- [x] 3.3 🤖 `src/lib/cn.ts` (`clsx` + `tailwind-merge`, з `extendTailwindMerge` під власні шкали `text-*`/`rounded-*`) + тест «`cn('text-14', 'text-16')` → `text-16`», «`cn('text-14', 'text-muted')` лишає обидва»; перевірка — `yarn test`

## 4. Тестова інфраструктура

- [x] 4.1 🤖 `vitest.config.ts` за D9 (jsdom для `.tsx`, node для `.ts`), `tests/setup.ts` з jest-dom і порожнім MSW `setupServer` (`onUnhandledFrame: 'error'` — так у MSW 3); скрипт `test`; перевірка — тривіальний тест компонента з RTL проходить
- [x] 4.2 🤖 `playwright.config.ts` (`tests/e2e`, `webServer: yarn dev`, chromium + webkit, mobile-проект 390×844); скрипт `test:e2e`; перевірка — порожній спек `goto('/')` проходить
- [x] 4.3 🤖 Скрипт `check` = `lint && typecheck && test`; перевірка — `yarn check` проходить (lint з'явиться в 6.1, до того — без нього)

## 5. Документ: root route і SEO (навчальний блок)

- [x] 5.1 🤖 Червоні тести:
  - `src/lib/seo.test.ts` — `seo()` без назви дає title `Filmoteka`; з назвою — `Filmoteka | Movies`; `og:image` — абсолютний на основі переданого `appUrl`; абсолютна `image` лишається як є; без `appUrl` і `image` — без `og:image`; є `twitter:card`;
  - `tests/e2e/document.spec.ts` — усі сценарії `document-shell`, крім секретів: `lang`, charset, viewport, title на `/` і на тестовому роуті з назвою (там же `og:image` — кореневий), robots meta на `/` і на неіснуючому шляху, `/robots.txt`, маніфест, шрифти без Google, `og:image`.

  Перевірка — тести червоні з очікуваних причин, а не через помилки імпорту.
- [x] 5.2 👤 Хелпер `src/lib/seo.ts` — `seo({ appUrl?, title?, description?, image? })`, що повертає масив `meta` для `head()` (правила — design.md, D8); перевірка — `seo.test.ts` зелений.
  - Підказка 1: функція чиста, без React і без env — `appUrl` приходить аргументом. Корінь передасть його, дочірні роути — ні; подумай, які теги тоді взагалі не треба виводити.
  - Підказка 2: формат елементів масиву — як у `head().meta` (див. Start → Document Head Management): `{ title }`, `{ name, content }`, `{ property, content }`. Абсолютну адресу з відносної й бази дає `new URL(path, base)` — він же прибирає подвійний слеш.
  - Підказка 3: `const t = title ? \`Filmoteka | ${title}\` : 'Filmoteka'`, далі `[{ title: t }, { property: 'og:title', content: t }, …]`; картинка — `const src = image ?? (appUrl ? '/og.png' : undefined)`, і якщо `src` є — `{ property: 'og:image', content: new URL(src, appUrl).href }` (для абсолютної `src` база ігнорується).
- [x] 5.3 👤 Справжній `__root.tsx`:
  - `createServerFn`, що повертає `env.APP_URL` (з `@/env.server`); `loader` кореня кличе її, `staleTime: Infinity` (design.md, D7);
  - `head({ loaderData })` з `charSet`, `viewport`, robots, маніфестом, іконками, CSS і `...seo({ appUrl: loaderData })`;
  - `shellComponent` з `<html lang="en">`;
  - тестовий роут `src/routes/e2e-titled.tsx` (адреса `/e2e-titled`) з `head: () => ({ meta: seo({ title: 'Movies' }) })`, щоб перевірити перекриття title (буде видалений у зміні 4).

  Перевірка — `document.spec.ts` зелений (маніфест і `robots.txt` уже лежать у `public/` з 5.4).
  - Підказка 1: `shellComponent` рендериться і для помилок/404 — тому robots meta має жити в корені, а не в сторінках. `head()` виконується й у браузері при навігації, тож `env` у ньому читати не можна — серверне значення має прийти даними роуту.
  - Підказка 2: `createServerFn().handler(() => …)` (Start → Server Functions) — тіло лишається на сервері, клієнт отримує RPC-виклик. `createRootRoute({ loader, staleTime, head, shellComponent })`; `head` отримує `{ loaderData }`. `<HeadContent />` у `<head>`, `<Scripts />` в кінці `<body>`; CSS — `import appCss from '@/styles/app.css?url'` → `links: [{ rel: 'stylesheet', href: appCss }]`. Іконки: `{ rel: 'icon', href: '/favicon.ico', sizes: '48x48' }`, `{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }`, `{ rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }`, `{ rel: 'manifest', href: '/manifest.webmanifest' }`.
  - Підказка 3: `const getAppUrl = createServerFn().handler(() => env.APP_URL)` в окремому модулі (наприклад `src/lib/app-url.ts`); у корені `loader: () => getAppUrl()`, `head: ({ loaderData }) => ({ meta: [{ charSet: 'utf-8' }, …, ...seo({ appUrl: loaderData })], links: [...] })`. Структура shell — як у твоєму `~/Documents/Projects/tanstack/src/routes/__root.tsx`, але без THEME_INIT_SCRIPT і девтулзів.
- [x] 5.4 🤖 `public/`: `robots.txt`, `og.png` зі старого проекту; іконки — з лого редизайну (дошка Main, канвас `1796824827-4f50`): `favicon.svg` (плитка 40×40, р8, `#f5b301`, play) і растри з нього — `favicon.ico` (16/32/48), `apple-touch-icon.png` (180, без прозорості), `icon-192x192.png`, `icon-512x512.png`; `public/manifest.webmanifest` з `theme_color`/`background_color` `#0b0b0f`; перевірка — `document.spec.ts` повністю зелений
- [x] 5.5 🤖 Рев'ю 5.2–5.3: коментарі по суті, правки — за погодженням; перевірка — користувач підтвердив, що рев'ю закрите

## 6. Лінт і конвенції

- [x] 6.1 🤖 `eslint.config.mjs` — порт `jackpot-sounds/eslint.config.mjs` за D3 (без Next; + react, react-hooks 7, tanstack router/query; ignore `routeTree.gen.ts`, `dist`, `.netlify`); скрипт `lint`; перевірка — `yarn lint` проходить на всьому, що вже є, а навмисно зіпсований відступ у `index.tsx` дає помилку
- [x] 6.2 🤖 Скіли: скопіювати `jackpot-sounds/.claude/skills/tailwind-format` (зі `scripts/`) і `specs-check`; `scripts/checkSpecsMerge.ts` + скрипт `specs:check` (D11); перевірка — `node .claude/skills/tailwind-format/scripts/scan_classnames.mjs src` відпрацьовує без помилок, `yarn specs:check` бачить активну зміну `bootstrap-project`

## 7. Env і серверна точка входу

- [x] 7.1 🤖 Червоні тести:
  - `src/env.server.test.ts` — парсинг валідного env, помилка з назвою змінної при відсутньому `TMDB_API_KEY`, помилка при невалідному `APP_URL`;
  - `tests/e2e/secrets.spec.ts` (або node-скрипт у `test`) — після `yarn build` з `TMDB_API_KEY=__leak_probe__` рядок не трапляється в `dist/client/**`.

  Перевірка — тести червоні.
- [x] 7.2 🤖 `src/env.server.ts` (zod) + server-only захист за D7 (перевірити import protection на встановленій версії Start; якщо немає — явний маркер); `src/server.ts` (`createServerEntry`), що імпортує env до обробки запитів; плагін `validateEnvOnDevStart` у `vite.config.ts`, бо в dev server entry вантажиться ліниво; `.env.example`; перевірка — тести 7.1 зелені, `TMDB_API_KEY= yarn dev` падає з повідомленням про `TMDB_API_KEY`

## 8. Netlify

- [x] 8.1 🤖 `netlify()` у `vite.config.ts`, `netlify.toml` (D10); перевірка — `yarn build` створює `dist/client` і серверну функцію, `yarn dev` і Playwright далі працюють (якщо ні — перемкнути `webServer` на `build + preview` і записати в design.md)
- 8.2 → перенесено в зміну 2 `tmdb-data-layer` (сайт на Netlify, `TMDB_API_KEY`/`APP_URL`, перший preview-деплой): там ключ уперше працює, тож деплой перевірить і інфраструктуру, і запити до TMDB.

## 9. Документація й завершення

- [x] 9.1 🤖 `CLAUDE.md` проекту: команди (`yarn dev/build/check/test:e2e/specs:check`), архітектура на цей момент (роутер, корінь, тема, env), посилання на `openspec/config.yaml` і master plan, нагадування про правила `tailwind-format`; README з тим самим коротше; перевірка — нова сесія Claude Code в репо знаходить команди без розпитувань
- [x] 9.2 🤖 Фінальна перевірка: `yarn check` і `yarn test:e2e` зелені, `yarn specs:check` без структурних помилок (`--verify` — воротар `/opsx:archive` після синхронізації: до неї він червоний за визначенням), `openspec validate bootstrap-project --strict` без помилок; перевірка — вивід усіх чотирьох команд показаний користувачу
