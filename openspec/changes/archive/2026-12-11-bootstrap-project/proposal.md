## Why

Репозиторій порожній: є лише `.gitignore` і openspec. Перш ніж переносити дані, i18n чи сторінки, потрібен робочий каркас TanStack Start. Він має одразу стояти на тих конвенціях, тестах і деплої, на яких житимуть решта 18 змін master plan'у. Каркас, зібраний «на потім», доведеться переробляти посеред сторінок.

## What Changes

**Каркас TanStack Start:**
- Vite 8 + `@tanstack/react-start`, файловий роутинг у `src/routes`, `src/router.tsx`, `__root.tsx` з SSR-документом, головна-заглушка `/`.
- React 19 + React Compiler.
- TypeScript 6.0 strict + `noUncheckedIndexedAccess`.

**Стилі:**
- Tailwind v4 через `@tailwindcss/vite`.
- `src/styles/app.css` з `@theme`: токени «Projector light» (кольори, шрифти, радіуси, брейкпоінти `sm 480 · md 768 · lg 1024 · xl 1320 · xxl 1440`).
- Шрифти Manrope і Fira Sans Extra Condensed, self-host, latin + cyrillic.
- `src/lib/cn.ts` (`clsx` + `tailwind-merge`) — для правила групування класів за брейкпоінтами.

**Документ і індексація:**
- `<html lang>`, `head()` з `charSet`, `viewport`, шаблоном заголовка `Filmoteka | %s` (як у старому), `robots: noindex, nofollow`, OG за замовчуванням.
- `public/robots.txt` з `Disallow: /`.
- `manifest.webmanifest` і іконки зі старого проекту, `theme_color` під новий фон.

**Інструменти:**
- ESLint 9 flat — порт `jackpot-sounds/eslint.config.mjs` без Next-правил, + `react-hooks`, `@tanstack/eslint-plugin-router`, `@tanstack/eslint-plugin-query`.
- Vitest 5 + Testing Library + MSW (окремий `vitest.config.ts`).
- Playwright з першим e2e-смоуком документа.
- Скрипти `dev`, `build`, `preview`, `lint`, `typecheck`, `test`, `test:e2e`, `check` (lint + typecheck + test).
- Yarn 4 (`.yarnrc.yml` як у старому проекті).

**Env:**
- `src/env.server.ts` — zod-валідація `TMDB_API_KEY` і `APP_URL` на старті сервера.
- `.env.example`.
- Ключ не має шляху в клієнтський бандл.

**Деплой:** Netlify через `@netlify/vite-plugin-tanstack-start` + `netlify.toml`. Конфіг деплою готовий (`yarn build` дає `dist/client` і серверну функцію). Сайт на Netlify і перший preview-деплой — у зміні 2.

**Документація й скіли:**
- `CLAUDE.md` проекту: команди, архітектура, конвенції, посилання на master plan.
- Скіли `tailwind-format` (зі скриптами) і `specs-check` (+ скрипт `specs:check`) з `jackpot-sounds`.

**Закриває з master plan:**
- O18 частково: брейкпоінти в одному місці, без PostCSS-тулчейна;
- O19: ESLint 9 flat, `yarn check`, валідований env.

Баги з реєстру ця зміна не закриває. Основу під 6.3 (локалізований документ) готує поле `lang`.

## Capabilities

### New Capabilities

- `document-shell`: HTML-документ, який сервер віддає на будь-який маршрут. Мова документа, базові метатеги, шаблон заголовка, закритість від індексації (метатег + `robots.txt`), маніфест та іконки, шрифти й базові стилі теми.

### Modified Capabilities

(немає — специфікацій ще немає)

## Impact

- Новий код: `package.json`, `.yarnrc.yml`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `netlify.toml`, `src/router.tsx`, `src/routes/__root.tsx`, `src/routes/index.tsx`, `src/styles/app.css`, `src/lib/cn.ts`, `src/env.server.ts`, `src/server.ts`, `public/*`, `tests/e2e/*`, `CLAUDE.md`, `.claude/skills/{tailwind-format,specs-check}`, `scripts/specs-check.*`.
- Залежності, нові:
  - runtime: `@tanstack/react-start`, `@tanstack/react-router`, `react` 19, `zod` 4, `clsx`, `tailwind-merge`, шрифти `@fontsource*`;
  - dev: `vite` 8, `@vitejs/plugin-react` 6, `@rolldown/plugin-babel`, `babel-plugin-react-compiler`, `tailwindcss` 4, `@tailwindcss/vite`, `typescript` ~6.0 (typescript-eslint поки не підтримує 7.x), ESLint 9 + плагіни, `vitest` 5, `@testing-library/react`, `msw`, `@playwright/test`, `@netlify/vite-plugin-tanstack-start`.
- TanStack Query і `@tanstack/react-router-ssr-query` сюди не входять, вони прийдуть у зміні 2 (`tmdb-data-layer`) разом із першими запитами.
- Зовнішні системи: жодних у цій зміні; сайт Netlify і його змінні заводяться в зміні 2.
