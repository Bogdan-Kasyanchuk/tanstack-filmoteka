---
paths:
  - "src/components/person/**"
  - "src/routes/people/*id.*"
  - "src/lib/mod*"
  - "tests/e2e/person.spec.ts"
  - "tests/e2e/career-map.spec.ts"
---

# Сторінка людини

Зміни `page-person` і `gallery-viewer-and-crew` (перегляд фото, свайп), вимоги —
spec `person-page`; дошки `Person`, `MobilePerson`, `PersonGallery`, `PhotoModal`,
`MobilePhotoModal`. Компоненти — `src/components/person/`.

- **Роут** `src/routes/people/$id.tsx`: `params` — `parseId` (`id` — число і в
  картках людей); `loader` — **паралельно** людина й тренди дня, обидва
  `ensureQueryData` через `personQueries(id)` (вхід трендів — рівно як у
  `/trending?type=person` і на головній, O6 — не розщеплювати); `head` — з
  `loaderData`, preload фото `kind: 'profile'`. `<PersonPage key={ id } />`:
  перехід між людьми — той самий роут, і без `key` позиція кільця й розгорнуті
  відділи дісталися б наступній людині.
- **Спільне з деталями:** `HeroPoster` (`kind="profile"`, `fallback` — ініціали),
  `TextWithFacts` (розклад Overview і Biography), `Fact.wide` — рядок фактів на
  всю ширину; `personFacts` повертає ті самі `Fact[]`. Фото нахиляється, як
  постер деталей: `data-tilt-area` у `PersonHero`, правила — `page-details.md`.
- **Фільмографія** — `filmographyGroups(person)`: відділ, яким людина відома →
  Acting → решта за кількістю. У DOM 12 рядків відділу, «Show more» монтує решту
  (`credit-lazy` — `content-visibility`, тож обводка фокуса `CreditRow` —
  всередину): рядків бувають сотні (O16). Так само згорнутий Crew деталей. Без JS
  решта — другим списком у `<noscript>`.
- **Карта кар'єри** (`3d-person-constellation`) — `CareerMap` між h2 і списками, лише
  наочний підсумок: `role="img"`, без фокусу, усе є й у списках. Перемикач
  відділів — `useState`, без JS схований (`[data-career-tabs]`).
  - Місця зірок, підписів, років і підлоги — `careerMapLayout.ts`, один на плоску
    карту (`CareerMapFlat`, SVG у відсотках, у HTML сервера) і сцену
    (`CareerMapScene`). Міняєш вигляд — міняй в обох; `project()` звірено з камерою.
  - `careerMap()` дає `null`, якщо тайтлів з датою й оцінкою менше трьох.
  - Файл не `careerMap.ts`: диск macOS не розрізняє регістру з `CareerMap.tsx`.
  - Жести — таблиця D7 у design.md: миша — наведення й клік, палець — два дотики.
- **Галерея** — ряд чи кільце за `galleryRowFrom(count)` (3 / md 5 / lg 6 / xl 8);
  колонки `PhotoRow` — ті самі числа. Для 4–8 фото в HTML обидва вигляди, зайвий
  ховає CSS (ширини сервер не знає); без JS обидва ховає `NO_SCRIPT_CSS`
  (`[data-photo-ring]`, `[data-photo-row]`), а всі фото — у `<noscript>`.
- **Поточне фото** — одна позиція `useHeroCarousel({ canAutoplay: false })` у
  `PhotoGallery` на ряд, кільце й модалку: відкрити фото — `carousel.move(delta)`,
  окремого індексу модалка не має. `PhotoDialog` — сусід ряду й кільця (один з них
  завжди `display: none`), після гідратації; вміст — лише поки відкрита.
- **Кнопка — шар поверх фото**, а не обгортка: заміна `<div>` на `<button>` після
  гідратації перемонтувала б картинку. У ряду — у кожному `GalleryPhoto`
  (`onOpen`), `alt` тоді порожній. У кільці — одна, над центральним місцем, поза
  шаром, що крутиться, з `pointer-events-none`: кліки й hover приймає слот під нею,
  клавіатуру — вона. Фокус після закриття: ряд — сам `<dialog>`, кільце — ця кнопка.
- **`photo-frame`** (app.css) — розмір фото модалки; 208 у ньому враховує й
  `max-height` браузера для `<dialog>` (`100% − 6px − 2em`).
- **Свайп** — `useRingDrag` (`src/lib/hooks/`, спільний з 3D-кільцем hero) на сцені
  кільця: кут `position + offset`, цілі фото — в
  `carousel.move`, відпустили — перехід доводить до найближчого. Захоплення
  вказівника — після порогу 8 px (інакше `click` дістався б сцені), `click` після
  перетягування гаситься, `touch-pan-y` лишає браузеру вертикальну прокрутку.
- **`PhotoRing`** — увігнуте CSS-3D-кільце (`--photo-step/radius/depth`), слоти —
  `ringWindow` (11 позицій, ключ — необмежена позиція, а не номер слота, як у
  `ringSlots`). Залишок для від'ємних — `src/lib/mod.ts`, один на всі каруселі.
- **e2e** — `tests/e2e/person.spec.ts`, карта — `career-map.spec.ts`; `PERSON_SIX_PHOTOS_ID` — перша людина
  трендів дня з шістьма фото (на неї веде «Trending today»); посилання «Missing
  person» в `/e2e-titled`. WebKit на macOS не фокусує кнопку кліком миші — фокус
  перевіряти з клавіатури; `preserve-3d` Playwright WebKit там не рендерить — клік
  по фото кільця лише в Chromium. Палець — `Input.synthesizeScrollGesture` (CDP).
