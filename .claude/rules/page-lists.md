---
paths:
  - "src/components/lists/**"
  - "src/routes/*/index*"
  - "src/routes/trending.tsx"
  - "src/components/ui/SearchParamTabs*"
  - "src/lib/listSearch*"
  - "src/lib/listTitle*"
  - "tests/e2e/lists.spec.ts"
---

# Сторінки списків

Зміна `page-lists`, вимоги — spec `list-pages` і ui-kit «Filter tabs».
Movies, TV Shows, People, Trending (`/trending` — без пункту в меню).

- **Патерн роуту** (зразок — `src/routes/movies/index.tsx`, його писав
  користувач; наступні сторінки повторюють):
  - `validateSearch: z.object({ … .default(…) })` — zod-схема напряму;
    переліки — з `src/tmdb/lists.ts` (`MOVIE_LIST_TYPES`, `TV_LIST_TYPES`,
    `TRENDING_TYPES`, `TRENDING_TIMES`), `page` — з `@/tmdb/input`. Не
    `.catch()` — він тихо показав би інший список;
  - `search: { middlewares: [ stripSearchParams({ …дефолти }) ] }` — значення
    за замовчуванням і `page: 1` не потрапляють у жодне посилання;
  - `onError: notFoundOnInvalidSearch` (`src/lib/listSearch.ts`) — невалідний
    search → 404. `notFound()` усередині `validateSearch` не працює: роутер
    загортає його в `SearchParamError`;
  - `loaderDeps` — рівно те, що читає `loader`; без нього зміна search не
    перезапускає `loader`;
  - фабрика опцій з `getLocale()` у момент виклику → `loader` →
    `ensureQueryData`, компонент → `Route.useLoaderDeps()` → `useSuspenseQuery`;
  - `head: ({ match })` — з `match.search` (адреса), не з `loaderDeps`;
    заголовок — `listTitle(розділ, [ фільтри ], page)` (`src/lib/listTitle.ts`),
    опис = підзаголовок списку.
- **Вигляд** — `src/components/lists/`: `ListLayout` (крихти, h1, підзаголовок,
  слот фільтрів, сітка, пагінація), `MediaListPage` (Movie і TV, конфіг
  `MEDIA_LISTS` у `mediaLists.ts`), `TrendingPage` (`TRENDING_LISTS` у
  `trendingLists.ts`, `MultiCard`). Тексти в конфігах — функції `m.*`, не рядки.
- **`SearchParamTabs`** (`src/components/ui/`) — фільтр-посилання на один
  search param: `to="."`, скидає `page`, інші params лишає. Поточний — за
  пропом `value`, а не за активністю `<Link>` (`activeOptions: { exact: true }`
  лише вирівнює позначку роутера). База — чипи mobile (`edge-fade` з `app.css`),
  `md:` — сегменти в «пігулці».
- **`FIRST_ROW`** (`src/components/cards/grid.ts`) — перший ряд сітки з `priority`.
- **e2e** — `tests/e2e/lists.spec.ts`; посилання «Invalid movie list» в
  `/e2e-titled` — для клієнтського переходу на `/movies?type=550`.
