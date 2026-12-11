# Filmoteka — TanStack Start

Каталог фільмів, серіалів і персон на TMDB API. Перепис `next-filmoteka` на
TanStack Start + Tailwind v4 + React Three Fiber. Проект водночас навчальний:
частину задач пише користувач (👤 у `tasks.md`) — їх не реалізовувати, поки
він сам не попросить; Claude дає червоний тест, підказки й рев'ю.

Мета, стек, конвенції, режим роботи — `openspec/config.yaml` (поле `context`).
Порядок змін, реєстр багів і оптимізацій — `openspec/handoffs/migration-master-plan.md`.
Робота йде змінами openspec: `/opsx:propose` → `/opsx:apply` → `/opsx:archive`.

## Команди

```bash
yarn dev            # dev-сервер на :3000 (SSR, емуляція Netlify); потрібен .env — див. .env.example
yarn build          # продакшн-збірка: dist/client + функція в .netlify/v1/functions
yarn preview        # перегляд збірки
yarn check          # lint + typecheck + test — критерій готовності зміни
yarn lint           # ESLint 9 flat (lint:fix — з автоправками)
yarn typecheck      # tsc --noEmit
yarn test           # Vitest: *.test.ts — node, *.test.tsx — jsdom (test:watch — у режимі стеження)
yarn test:e2e       # Playwright: chromium, webkit, mobile 390×844; сам піднімає yarn dev
yarn specs:check    # звірка дельт специфікацій з головними (скіл specs-check); --verify перед архівом
```

e2e не потребує `.env`: `playwright.config.ts` передає dev-серверу тестові
`APP_URL=http://localhost:3000` і `TMDB_API_KEY`. Але якщо `.env` є, плагін Start
`load-env` перезаписує ними тестові значення — тоді `APP_URL` у `.env` має бути
`http://localhost:3000`, інакше впаде перевірка `og:image`. Якщо `yarn dev` уже
запущений, Playwright бере його (`reuseExistingServer`) з його env.

## Архітектура

- **Роутинг** — файловий, `src/routes/*`. `src/routeTree.gen.ts` генерує
  плагін Start — не редагувати. `src/router.tsx` — `getRouter()` (новий роутер
  на кожен серверний запит) і `Register` для типобезпеки.
- **Документ** — `src/routes/__root.tsx`: `head()` (charset, viewport,
  robots `noindex, nofollow`, маніфест, іконки, CSS, `seo()`) і
  `shellComponent` (`<html>`, `<HeadContent />`, `<Scripts />`). `shellComponent`
  рендериться й на помилках/404 — усе, що має бути в кожному документі, живе тут.
- **SEO** — `src/lib/seo.ts`: `seo({ appUrl?, title?, description?, image? })` →
  масив `meta` (шаблон `Filmoteka | X`, OG, Twitter). Корінь передає `appUrl`,
  дочірні роути — лише `title`.
- **`head()` ізоморфний** — при клієнтській навігації він виконується в
  браузері. Серверні значення (`APP_URL`) приходять у нього через
  `createServerFn` → `loader` → `head({ loaderData })`, а не читанням env.
- **Env** — `src/env.server.ts` (zod): `TMDB_API_KEY`, `APP_URL`. Суфікс
  `.server.ts` — захист: import protection Start не пускає такі файли в
  клієнтський бандл (build падає). `src/server.ts` імпортує env першим, а
  плагін у `vite.config.ts` перевіряє його на старті `yarn dev`.
  `tests/e2e/secrets.spec.ts` шукає ключ у `dist/client`.
- **Тема** — один `@theme` у `src/styles/app.css` («Projector light»): кольори
  `bg/surface/panel/raised/text/muted/dim/lamp/beam/adult`, шрифти `font-sans`
  (Manrope) і `font-display` (Fira Sans Extra Condensed 800), власні шкали
  `text-10…text-120`, `rounded-8/12/16`, брейкпоінти `sm 480 · md 768 · lg 1024 ·
  xl 1320 · xxl 1440`. Стандартні `text-sm`, `rounded-lg` тощо **скинуті** — не
  працюють.
- **`src/lib/breakpoints.ts`** — ті самі числа для `sizes`/`matchMedia`;
  **`src/lib/cn.ts`** — `clsx` + `tailwind-merge`, навчений власних шкал. Обидва
  мають тести, що звіряють їх з `app.css`: додав токен у CSS — онови й тут.
- **Vite-плагіни** (порядок важливий): `tailwindcss` → `tanstackStart` →
  `viteReact` → `babel` (React Compiler) → `netlify`. Емуляція edge-функцій
  Netlify вимкнена — вона валить dev (design.md зміни `bootstrap-project`, D10).
- **Тести** — `tests/setup.ts`: jest-dom і MSW `setupServer` з
  `onUnhandledFrame: 'error'` (жодних справжніх запитів з тестів).

## Код

- 4 пробіли, `;`, одинарні лапки, пробіли всередині `{ }` і `[ ]` — це ловить ESLint.
- Компоненти — `export default function`; пропси — `type Props`, читаються як
  `props.x`, без деструктуризації.
- Імпорти: зовнішні → `@/` → відносні, порожній рядок між групами, за алфавітом
  (ESLint `import/order` + `sort-imports`).
- Два правила, яких ESLint **не** ловить — скіл `tailwind-format`
  (`.claude/skills/tailwind-format/`):
  1. Класи групуються по брейкпоінтах: плаский `className` — поки всі класи з
     однієї групи; інакше `cn([…])`, рядок на групу, порядок база → `max-*` →
     `sm` → `md` → `lg` → `xl` → `xxl`.
  2. Стрілка, що нічого не повертає, має блокове тіло.

  Ревізія: `node .claude/skills/tailwind-format/scripts/scan_classnames.mjs src`
  (і `scan_cn_order`, `scan_values`, `scan_arrows`).
