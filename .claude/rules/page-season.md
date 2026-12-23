---
paths:
  - "src/components/season/**"
  - "src/routes/tv-shows/*season*"
  - "src/components/ui/Modal*"
  - "src/components/ui/YouTubePlayer*"
  - "tests/e2e/season.spec.ts"
---

# Сторінка сезону

Зміна `page-season-episode-modal`, вимоги — spec `season-page`; дошки `Season`,
`MobileSeason`, `EpisodeModal*`, `MobileEpisodeModal*`. Компоненти —
`src/components/season/`.

- **Роут** `src/routes/tv-shows/$id_.season.$season.tsx` (його писав
  користувач): невкладений (`$id_`), `params` — `parseId` / `parseSeason`
  (сезон 0 — Specials, ведучі нулі — 404). `?episode` — **стан модалки**, а не
  фільтр: `z.optional(z.int().check(z.positive()))` без значення за замовчуванням +
  `notFoundOnInvalidSearch`; `loaderDeps: { episode }`; `loader` — паралельно
  сезон і (якщо є) епізод через `seasonQueries(id, season, episode?)`.
  Невідомий епізод — 404 від самого запиту. `head` — «<епізод> — <шоу>:
  <сезон>», тож `<title>` іде за модалкою.
- **`useEpisodeNavigation()`** → `{ episode, openOptions(n), stepOptions(n),
  close() }`. Відкриття карткою — push з `state.episodeFromSeason` (тип —
  `HistoryState` у `src/router.tsx`), крок — replace з тією ж позначкою,
  закриття — `history.back()` з позначкою або replace на адресу без `episode`
  без неї (пряма адреса). Скрізь `resetScroll: false`. Back після кроків
  закриває модалку, а не гортає епізоди. Не замінювати на `useState` чи
  `useCanGoBack()`: позначка мусить пережити оновлення й Back/Forward.
- **Вигляд:** `SeasonPage` = `SeasonHero` → `EpisodeGrid` (`EpisodeCard`, перші
  `EPISODE_FIRST_ROW` = 4 з `priority`) → `EpisodeDialog`, лише коли
  `episode` є (без нього `<dialog>` у DOM немає). Поточна картка —
  `data-current`. Затемнення картки — у блока тексту (`soft-shade`, `pt-10` і
  `--shade-start` від його верху), а не в картки: дворядкова назва росте разом зі
  своїм фоном. Стереже `contrast.spec.ts`.
- **Нахил постера** — як на деталях: `data-tilt-area` на `<section>` у
  `SeasonHero`, правила — `page-details.md`.
- **`EpisodeDialog`** — `Modal size="tall"`; стрілки — `IconLink` зі
  `stepOptions`, на краях — неактивна `IconButton` (фокус переходить на
  протилежну); лічильник — позиція в `season.episodes`; `busy` (`aria-busy` +
  приглушення) поки роутер вантажить інший епізод. Таб — `useState`, при кроці
  лишається, якщо в новому епізоді він є. Крок довший за `defaultPendingMs`
  показує `PendingPage` замість сторінки (design.md, Risks).
- **`Modal`** (`src/components/ui/`): `size` `fit` | `tall`; з сервера
  приходить з атрибутом `open` (немодальний, вигляд —
  `dialog[open]:not(:modal)` в `app.css`), після гідратації — `showModal()`;
  «Close» — `<form method="dialog">`, тож закривається й без JS; `onClose` —
  лише закриття користувачем, не пропом.
- **Таби модалки** — `EpisodeTabs`, ARIA tabs (roving `tabIndex`, ←/→/Home/End,
  неактивні панелі `hidden`); список — чиста `episodeTabs()` у
  `episodeTabList.ts` (не `episodeTabs.ts`: на macOS `./EpisodeTabs` знаходив би
  його). Без JS `NO_SCRIPT_CSS` ховає `[role=tablist]` у `[data-tabs]` і
  показує всі панелі — правило в `@layer base` з `!important`, бо preflight
  ховає `[hidden]` так само. Media монтується лише в активній панелі: відео
  (`VideoPreview playing` → `YouTubePlayer` на місці прев'ю) зупиняється при
  перемиканні таба й кроці.
- **e2e** — `tests/e2e/season.spec.ts` (фікстури: сезон 1, повні епізоди 1 і 2;
  епізоду 3 немає). Посилання «Missing season» і «Invalid episode» в
  `/e2e-titled` — для клієнтських 404. Перед другим `goto` поспіль чекай
  `networkidle`: WebKit інакше рве перехід `replaceState` старої сторінки.
