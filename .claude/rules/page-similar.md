---
paths:
  - "src/components/similar/**"
  - "src/routes/*/*similar*"
  - "tests/e2e/similar.spec.ts"
---

# Сторінки схожих

Зміна `page-similar`, вимоги — spec `similar-page`; дошки `Similar`, `SimilarTV`,
`MobileSimilar`, `MobileSimilarTV`. `/movies/$id/similar` і
`/tv-shows/$id/similar` — один `SimilarPage` (`src/components/similar/`).

- **Роут** (зразок — `src/routes/movies/$id_.similar.tsx`, його писав
  користувач): невкладений (`$id_`), `params` — `parseId`; search — як на
  списках (`page.default(1)` + `stripSearchParams` + `notFoundOnInvalidSearch`
  + `loaderDeps: { page }`); `loader` — **паралельно** деталі й схожі, потім
  `notFound()` за даними: `!hasSimilar` (та сама умова, що ховає кнопку Similar
  на деталях) або порожня сторінка; `head` — `listTitle(…, [ назва ], page)` з
  `loaderData` і `match.search`.
- **`similarQueries(media, id, page)`** — фабрика (мова в момент виклику);
  вхід деталей — рівно як у `detailsQueries`, тож запис кешу спільний (O5):
  перехід деталі ↔ схожі не запитує деталі вдруге. Тест фабрики звіряє ключі.
  Не розщеплювати.
- **`SimilarTitleCard`** — уся картка одне посилання на деталі (`alt=""` у
  постера й фону); фон — розмитий бекдроп `w300`, без бекдропа — `bg-panel`;
  розмітка одна, «Back to …» переїжджає праворуч від `md`. h1 —
  `SectionTitle as="h1"` (48 / 42 / 32).
- **Тести:** e2e `tests/e2e/similar.spec.ts`; сценарій мока `SIMILAR_NONE_ID`
  (деталі 550 з порожнім `similar`) і посилання «Movie without similar» в
  `/e2e-titled`. Фікстури схожих 550 — дві сторінки: `lookup` спершу бере
  запис саме цієї `page`, інакше будь-який запис ресурсу. Запити server fn в
  e2e розрізняє назва експорту в id (`/_serverFn/<base64 JSON>`, лише dev);
  preload за наміром (hover карток) запитує деталі **інших** id — фільтруй за id.
