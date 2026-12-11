## Why

Каркас стоїть, а даних ще немає: жодна сторінка з фази B не почнеться без шару, який ходить у TMDB. У старому проекті цей шар — головне джерело багів і зайвої ваги:
- проксі з трьома allow-list'ами;
- сирий TMDB у HTML;
- нулі замість «невідомо»;
- англійські назви країн в uk;
- ~15 ручних пар key + fn.

Його треба зробити один раз і правильно, до першої сторінки. Тоді сторінки лише споживатимуть готові view model через `queryOptions`.

## What Changes

**Ядро:**
- `fetchTmdb` — єдиний вихід у TMDB, лише на сервері:
  - таймаут 8 с;
  - типізована помилка `TmdbError` без ключа в повідомленні;
  - 404 і сторінка за межами списку → `notFound()`;
  - відповідь, що не пройшла схему → помилка, а не тихий `undefined`.
- Необов'язкова змінна `TMDB_API_URL` (за замовчуванням `https://api.themoviedb.org/3`), щоб e2e ходив у локальний мок.

**Схеми й view model:**
- zod-схеми лише тих полів TMDB, які ми показуємо, з реальною nullable-ністю.
- `.transform()` у view model на сервері:
  - `""` і `0`, які означають «невідомо», → `null`;
  - назви країн і мов через `Intl.DisplayNames` мовою сторінки;
  - en-фолбек порожніх overview/biography в uk;
  - злиття дублів у credits;
  - стабільний `key` кожної картки;
  - готові посилання на соцмережі.

**Server functions (`createServerFn` + zod-валідація входу), по одній на операцію, Movie і TV — через `media`:**

| Операція | Для чого |
|---|---|
| `getMediaList` | списки фільмів і серіалів за `type` |
| `getHomeHero` | `movie/popular` p1 з назвами жанрів |
| `getTrending` | тренди `all/movie/tv/person` × `day/week` |
| `getPeopleList` | популярні люди |
| `getMediaDetails` | деталі + credits, відео, соцмережі, page 1 recommendations, `hasSimilar` — одним запитом |
| `getRecommendations`, `getSimilar` | наступні сторінки |
| `getReviews` | відгуки, завжди en |
| `getSeason` | сезон разом з назвою й роком шоу — одним запитом |
| `getEpisode` | епізод для модалки: опис, crew, гості, кадри, відео, IMDb/Wikidata |
| `getPerson` | людина + фільмографія, галерея, соцмережі |
| `getSearch` | сторінка пошуку |
| `getSearchPreview` | попап: групи movie/tv/person + повні лічильники TMDB |
| `getOrganization` | попап компанії / мережі |

**Кеш:**
- Одна таблиця свіжості для трьох класів (`list`, `details`, `search`). З неї беруться `staleTime` у `queryOptions` і CDN-заголовки відповідей.
- Документ отримує найкоротший термін серед своїх даних.

**Query:**
- `@tanstack/react-query` + `@tanstack/react-router-ssr-query`.
- `QueryClient` на кожен запит у `getRouter()`, контекст роутера `{ queryClient }`.
- Одна фабрика `queryOptions` на операцію; ключ завжди містить locale, крім reviews.

**Тести:**
- Фікстури реальних відповідей TMDB (en + uk), записані скриптом.
- MSW-обробники на фікстурах для Vitest.
- Локальний мок TMDB для Playwright.

**Заглушка `/`:** показує кілька популярних фільмів через `loader → ensureQueryData` + `useSuspenseQuery`. Це наскрізна перевірка SSR, дегідратації й preview-деплою. Справжня головна — у зміні 6.

**👤 задачі:**
- `getMediaList` + `mediaListQueryOptions` (у master plan — `getMovies`; за конвенцією медіа-модуля — одна функція для Movie і TV, погоджено 2026-12-11).
- Обліковий запис: сайт на Netlify, змінні, перший preview-деплой (перенесено з `bootstrap-project`, 8.2).

**Передумова (закрита):** на `develop` був червоний `src/lib/seo.test.ts`: код давав шаблон заголовка `X | Filmoteka`, а тест і spec `document-shell` — `Filmoteka | X`. Користувач підтвердив, що новий порядок свідомий; spec і тести оновлено (задача 0.1).

**Закриває з master plan.**

Баги:
- 3.1 — унікальні ключі карток у змішаних списках;
- 3.2 — дані: дублі в combined credits і crew злиті;
- 5.1 — `null` замість нуля;
- 5.3 — назви країн замість ISO;
- 5.5 — дані: справжній відділ crew, кількість епізодів TV-ролі;
- 6.1 — en-фолбек текстів;
- 6.2 — мови й країни через `Intl.DisplayNames`, однаково для movie і TV;
- 6.4 — `timezone` для TV-списків;
- 7.2 — таймаут;
- 7.3 — межі `page`, валідація всіх параметрів.

Оптимізації: O1, O2, O3, O4, O6, O8, O15, O17. O7 — частина `queryOptions` (loader'и — у сторінкових змінях).

Зміна без сторінок, дошки канвасу верстатися не будуть. Потреби в даних звірено з журналом і дошками Main, Detail, Person, SearchPopover, Search (канвас `1796824827-4f50`).

## Capabilities

### New Capabilities

- `tmdb-data`: як решта застосунку отримує дані TMDB:
  - перелік операцій і їхній вхід;
  - форма й локалізація view model;
  - сигнали «не знайдено» та «помилка»;
  - свіжість і кешування;
  - гарантія, що ключ і сирі відповіді не потрапляють у браузер.

### Modified Capabilities

(немає — `document-shell` не змінює вимог; заглушка `/` лишається заглушкою)

## Impact

- Новий код:
  - `src/tmdb/*` (ядро, схеми, server fn, `queryOptions`);
  - `src/lib/locale.ts`;
  - `src/router.tsx` (QueryClient, SSR-інтеграція);
  - `src/routes/__root.tsx` (`createRootRouteWithContext`);
  - `src/routes/index.tsx` (дані на заглушці);
  - `src/env.server.ts` (`TMDB_API_URL`);
  - `tests/fixtures/tmdb/*`, `tests/msw/*`, `tests/e2e/tmdb-mock/*`;
  - `scripts/record-tmdb-fixtures.ts`.
- Конфіги: `playwright.config.ts` (другий `webServer` — мок TMDB), `vitest.config.ts` (тестовий env), `.env.example`.
- Залежності: `@tanstack/react-query` 5.108, `@tanstack/react-router-ssr-query` 1.167 (peer `@tanstack/react-router >=1.170.33` — у нас 1.171).
- Зовнішні системи: TMDB API (ключ v3); Netlify — сайт, змінні `TMDB_API_KEY`/`APP_URL`, CDN-кеш відповідей функції.
- Документація: `CLAUDE.md` (розділ «Дані»), master plan (позначки закритих пунктів).
