# Filmoteka

Каталог фільмів, серіалів і персон на [TMDB API](https://developer.themoviedb.org/),
англійською та українською. Перепис `next-filmoteka` на TanStack Start.

![Головна сторінка Filmoteka](docs/home.jpg)

## Що вміє

- **Списки** фільмів, серіалів, людей і трендів: фільтри й номер сторінки — в адресі.
- **Сторінки** фільму, серіалу, сезону й людини; епізод відкривається модалкою зі
  своєю адресою, відео — на місці.
- **Пошук** — сторінка `/search` і попап у хедері, з кількістю за типами.
- **3D** на three.js: карта кар'єри на сторінці людини й постери, що падають, на 404.
  На слабких пристроях, без WebGL і без JS — плоска версія.
- **Доступність:** WCAG 2.2 AA, клавіатура, скрінрідер, `prefers-reduced-motion`.
- Основне працює й без JavaScript: сторінки рендерить сервер.

## Стек

React 19 + React Compiler · TanStack Start, Router і Query · Tailwind CSS v4 ·
Paraglide JS · zod · React Three Fiber, drei, rapier · Vitest, Testing Library,
MSW · Playwright, axe · Netlify.

## Старт

Потрібні Node 24+ і Yarn 4 (через Corepack).

```bash
yarn install
cp .env.example .env   # заповнити TMDB_API_KEY
yarn dev               # http://localhost:3000
```

| Змінна | Що це |
|---|---|
| `TMDB_API_KEY` | ключ TMDB API (v3); лише на сервері |
| `APP_URL` | адреса застосунку без `/` в кінці — для абсолютних посилань у прев'ю |

## Структура

```
messages/            тексти en / uk
src/routes/          сторінки (файловий роутинг), __root.tsx — документ
src/components/      компоненти: shell, ui, cards і по теці на сторінку
src/components/scene/  обгортка 3D-сцен
src/tmdb/            дані: server functions, схеми відповідей, свіжість кешу
src/lib/             форматування, SEO, картинки, хуки
src/styles/app.css   тема й утиліти Tailwind
tests/               e2e, фікстури TMDB, помічники
openspec/            специфікації й історія змін
```

## Команди

| Команда | Що робить |
|---|---|
| `yarn dev` | dev-сервер на :3000 |
| `yarn build` | продакшн-збірка під Netlify |
| `yarn preview` | перегляд збірки |
| `yarn check` | lint + typecheck + unit-тести |
| `yarn test:e2e` | Playwright: chromium, webkit, mobile, далі збірка |
| `yarn specs:check` | звірка специфікацій openspec |

## Тести й бюджети

e2e не потребує ключа: мок TMDB віддає записані фікстури. Перед першим запуском —
`yarn playwright install chromium webkit`, свій `yarn dev` зупинити.

| Що стежить | Файл |
|---|---|
| правила WCAG 2.2 AA на всіх сторінках | `tests/e2e/a11y.spec.ts` |
| контраст тексту поверх картинок | `tests/e2e/contrast.spec.ts` |
| ключ TMDB не потрапляє у браузер | `tests/e2e/secrets.spec.ts` |
| вага коду (gzip): спільний ≤ 180 KB, карта кар'єри ≤ 225 KB, сцена 404 ≤ 1040 KB | `tests/e2e/budget.spec.ts` |

Лише бюджети: `yarn test:e2e budget --no-deps`.

## Деплой

Netlify збирає `yarn build` (`netlify.toml`); `TMDB_API_KEY` і `APP_URL` — у
налаштуваннях сайту. Після деплою:

```bash
node scripts/check-deploy.ts https://адреса-сайту
```

Сайт навмисно закритий від індексації (`noindex`, `robots.txt Disallow: /`).

## Документація

- Конвенції й архітектура — [`CLAUDE.md`](CLAUDE.md), окремих сторінок — [`.claude/rules/`](.claude/rules).
- Мета, стек, правила — [`openspec/config.yaml`](openspec/config.yaml).
- План перепису — [`openspec/handoffs/migration-master-plan.md`](openspec/handoffs/migration-master-plan.md).
