# Filmoteka

Каталог фільмів, серіалів і персон на [TMDB API](https://developer.themoviedb.org/).
TanStack Start (SSR) · Tailwind CSS v4 · React 19 + React Compiler · Netlify.

## Старт

Потрібні Node 24+ і Yarn 4 (через Corepack).

```bash
yarn install
cp .env.example .env   # заповнити TMDB_API_KEY
yarn dev               # http://localhost:3000
```

## Команди

| Команда | Що робить |
|---|---|
| `yarn dev` | dev-сервер на :3000 |
| `yarn build` | продакшн-збірка під Netlify |
| `yarn check` | lint + typecheck + unit-тести |
| `yarn test:e2e` | Playwright (chromium, webkit, mobile) |
| `yarn specs:check` | звірка специфікацій openspec |

## Документація

- Конвенції й архітектура — [`CLAUDE.md`](CLAUDE.md), окремих сторінок — [`.claude/rules/`](.claude/rules).
- Мета, стек, правила — [`openspec/config.yaml`](openspec/config.yaml).
- План перепису — [`openspec/handoffs/migration-master-plan.md`](openspec/handoffs/migration-master-plan.md).

Сайт навмисно закритий від індексації (`noindex`, `robots.txt Disallow: /`).
