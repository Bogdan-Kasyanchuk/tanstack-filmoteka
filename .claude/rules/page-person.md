---
paths:
  - "src/components/person/**"
  - "src/routes/people/*id.*"
  - "src/lib/mod*"
  - "tests/e2e/person.spec.ts"
---

# Сторінка людини

Зміна `page-person`, вимоги — spec `person-page`; дошки `Person`, `MobilePerson`,
`PersonGallery`. Компоненти — `src/components/person/`.

- **Роут** `src/routes/people/$id.tsx`: `params` — `parseId` (`id` — число і в
  картках людей); `loader` — **паралельно** людина й тренди дня, обидва
  `ensureQueryData` через `personQueries(id)` (вхід трендів — рівно як у
  `/trending?type=person` і на головній, O6 — не розщеплювати); `head` — з
  `loaderData`, preload фото `kind: 'profile'`. `<PersonPage key={ id } />`:
  перехід між людьми — той самий роут, і без `key` позиція кільця й розгорнуті
  відділи дісталися б наступній людині.
- **Спільне з деталями:** `HeroPoster` (`kind="profile"`, `fallback` — ініціали),
  `TextWithFacts` (розклад Overview і Biography), `Fact.wide` — рядок фактів на
  всю ширину; `personFacts` повертає ті самі `Fact[]`.
- **Фільмографія** — `filmographyGroups(person)`: відділ, яким людина відома →
  Acting → решта за кількістю. У DOM 12 рядків відділу, «Show more» монтує решту
  (`credit-lazy` — `content-visibility`, тож обводка фокуса `CreditRow` —
  всередину). Не CSS-згортання, як у Crew: рядків бувають сотні (O16). Без JS
  решта — другим списком у `<noscript>`. Списки — fallback карти кар'єри зміни 15.
- **Галерея** — ряд чи кільце за `galleryRowFrom(count)` (3 / md 5 / lg 6 / xl 8);
  колонки `PhotoRow` — ті самі числа. Для 4–8 фото в HTML обидва вигляди, зайвий
  ховає CSS (ширини сервер не знає); без JS обидва ховає `NO_SCRIPT_CSS`
  (`[data-photo-ring]`, `[data-photo-row]`), а всі фото — у `<noscript>`.
- **`PhotoRing`** — увігнуте CSS-3D-кільце (`--photo-step/radius/depth`), стан —
  `useHeroCarousel({ canAutoplay: false })`, слоти — `ringWindow` (11 позицій,
  ключ — необмежена позиція, а не номер слота, як у `ringSlots`). Залишок для
  від'ємних — `src/lib/mod.ts`, один на всі каруселі.
- **e2e** — `tests/e2e/person.spec.ts`; `PERSON_SIX_PHOTOS_ID` — перша людина
  трендів дня з шістьма фото (на неї веде «Trending today»); посилання «Missing
  person» в `/e2e-titled`. WebKit на macOS не фокусує кнопку кліком миші — фокус
  перевіряти з клавіатури.
