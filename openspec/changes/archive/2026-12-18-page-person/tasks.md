## 1. Фундамент: канвас, повідомлення, спільні цеглини

- [x] 1.1 🤖 Перевірити версію канвасу. Якщо вже не `1797513269-af31` — перечитати `Person`, `MobilePerson`, `PersonGallery` і журнал, записати нову версію в design.md (Context). Перевірка — у design.md актуальна версія; розбіжності виправлені в артефактах або їх немає.
- [x] 1.2 🤖 Повідомлення (D8): нові ключі в обидва `messages/*.json`, новий `page_person_description`, видалити `section_career`, `section_acting`, `section_producing`. Перевірка — `yarn i18n:compile` без помилок, `yarn vitest run src/lib/messages.test.ts` зелений, `grep` видалених ключів у `src` порожній.
- [x] 1.3 🤖 `src/lib/mod.ts` з тестом (від'ємні числа); `ringSlots` і `useHeroCarousel` переходять на нього. Перевірка — `yarn vitest run src/lib/mod.test.ts src/components/home` зелений без змін наявних тестів.
- [x] 1.4 🤖 `HeroPoster`: `kind` і `fallback` (D2). RTL: `profile` дає `srcset` з h632, без фото — переданий `fallback`, без пропсів — як було. Перевірка — `yarn vitest run src/components/details src/components/season` зелений.
- [x] 1.5 🤖 `TextWithFacts` з `Overview`, `Fact.wide` і `Facts` (D3). Перевірка — `yarn vitest run src/components/details` зелений без змін очікувань про вигляд Overview.
- [x] 1.6 🤖 `src/lib/imageSizes.ts`: фото ряду галереї, фото кільця, постер рядка фільмографії; звірка брейкпоінтів у `tmdbImage.test.ts`. Перевірка — `yarn vitest run src/lib/tmdbImage.test.ts` зелений.

## 2. Роут

- [x] 2.1 🤖 `src/components/person/personQueries.ts` з тестом (D1): ключі `['tmdb', 'person', { id, locale }]` і трендів — ті самі, що в `/trending?type=person`; зміна мови між викликами дає інший ключ. Перевірка — `yarn vitest run src/components/person` зелений.
- [x] 2.2 🤖 Червоний тест `src/routes/people/$id.test.ts` (D9; spec «Person addresses», «Person document»): `parse` (`17288`, `abc`, `0`, `017288`), `stringify`, два запити разом, повертає людину, `head` en / uk, з фото, без фото, без `loaderData`. Перевірка — `yarn vitest run src/routes/people` падає саме на заглушці.
- [x] 2.3 🤖 Роут `src/routes/people/$id.tsx`: `params`, `loader`, `head`, `<PersonPage key={ id } />` (тимчасово — лише h1); `PersonTile`, `PersonCard`, `PersonRow` передають числовий `id`. Перевірка — тести 2.2 і `yarn vitest run src/components` зелені, `yarn typecheck` зелений.

## 3. Hero, біографія, тренди

- [x] 3.1 🤖 `PersonHero` + RTL (D2; spec «Person hero»): крихти й посилання на `/uk/people`, бейдж відділу мовою сторінки, «18+», h1, соцмережі з TikTok і YouTube; без фото — ініціали й жодного `<img>`; без відділу — без бейджа. Перевірка — `yarn vitest run src/components/person` зелений.
- [x] 3.2 🤖 `personFacts` з тестом (D3; spec «Biography and facts»): порядок рядків, en / uk дати, `deathday`, `homepage` посиланням, порожні не повертаються. Перевірка — `yarn vitest run src/components/person` зелений.
- [x] 3.3 🤖 `TrendingPeople` + RTL (D7): плитки з відділом, посилання на `/trending?type=person`, порожній список — нічого. Перевірка — `yarn vitest run src/components/person` зелений.

## 4. Фільмографія

- [x] 4.1 🤖 `filmographyGroups` з тестом (D4; spec «Filmography by department»): 86 і 15 на фікстурі; відомий відділ першим, далі Acting, далі за кількістю; без ролей — без Acting. Перевірка — `yarn vitest run src/components/person` зелений.
- [x] 4.2 🤖 `CreditRow` + RTL: посилання на `/movies/…` і `/tv-shows/…` з мовою; «as …», кількість епізодів лише в серіалу, тип, рік; без ролі, року й постера — без порожніх елементів; обводка фокуса всередину. Перевірка — `yarn vitest run src/components/person` зелений.
- [x] 4.3 🤖 `Filmography` + RTL, утиліта `credit-lazy` в `app.css` (D4; spec «Long departments are folded»): 12 → 86 → 12 в Acting без впливу на Production, `aria-expanded`, фокус на кнопці; відділ із 12 — без кнопки; `renderToString` має решту рядків у `<noscript>`. Перевірка — `yarn vitest run src/components/person` зелений.

## 5. Галерея

- [x] 5.1 🤖 `galleryRowFrom` і `ringWindow` з тестами (D5, D6): межі 3 / 4 / 5 / 6 / 7 / 8 / 9; вікно з 11 позицій, циклічний індекс, один крок міняє одну позицію з кожного краю, менше фото за вікно. Перевірка — `yarn vitest run src/components/person` зелений.
- [x] 5.2 🤖 `GalleryPhoto` (hover: рамка, масштаб, ★ і голоси) і `PhotoRow` + RTL (spec «Photo gallery»): `alt` з іменем і номером, фото без голосів — без бейджів. Перевірка — `yarn vitest run src/components/person` зелений.
- [x] 5.3 🤖 `PhotoRing` зі стрілками, `animate-pan` в `app.css` і маска країв (`mask-x-from-88%`) (D6; spec «Photo ring controls») + RTL: «1 / 21» → Next → «2 / 21», Previous з першого → «21 / 21»; кільце `aria-hidden`; live-область `off`, після кроку `polite`. Перевірка — `yarn vitest run src/components/person` зелений.
- [x] 5.4 🤖 `PhotoGallery`: класи видимості за `galleryRowFrom`, `<noscript>` із сіткою, правила `[data-photo-ring]` / `[data-photo-row]` у `NO_SCRIPT_CSS` (D5, D6). RTL: 1 фото — нічого, 3 — лише ряд, 6 — обидва, 21 — лише кільце. Перевірка — `yarn vitest run src/components/person` зелений.

## 6. Складання

- [x] 6.1 🤖 `PersonPage`: hero → `TextWithFacts` → `Filmography` → `PhotoGallery` → `TrendingPeople`; тимчасова розмітка з 2.3 прибирається. RTL: порядок h2 (spec «Sections in order»), людина без фільмографії, фото й біографії — без порожніх секцій. Перевірка — `yarn vitest run src/components/person src/routes/people` зелений.
- [x] 6.2 🤖 Звірка з дошками в браузері: `/people/17288` на 1440, 1024, 768 і 390, зокрема hover фото, крок кільця й розгорнутий Acting; консоль без помилок гідратації. Перевірка — скриншоти чотирьох ширин; розбіжності виправлені або записані у «Відхилення від дошок».

## 7. e2e

- [x] 7.1 🤖 Опори (D9): `PERSON_SIX_PHOTOS_ID` у `tests/e2e/tmdb-mock/scenarios.ts`, «Missing person» в `/e2e-titled`. Перевірка — `yarn typecheck` зелений.
- [x] 7.2 🤖 `tests/e2e/person.spec.ts` — вміст і документ: en і uk, desktop і mobile; h2 по порядку; факти; «Read more»; `<title>`; `Netlify-CDN-Cache-Control` з `s-maxage=3600`; 404 SSR (`abc`, `0`, `017288`, `999999999`) і клієнтський. Перевірка — `yarn test:e2e person` зелений (без запущеного `yarn dev`).
- [x] 7.3 🤖 Взаємодія: «Show more» / «Show less»; стрілки кільця; шість фото на 390 / 768 / 1024; hover показує голоси (chromium); перехід на людину з трендів скидає стан — з моком людини за `PERSON_SIX_PHOTOS_ID` або перехопленням посилання; «All trending people today» без запиту `/_serverFn` трендів. Перевірка — `yarn test:e2e person` зелений.
- [x] 7.4 🤖 Без JS (spec «Person renders on the server and without JavaScript»): 86 і 15 рядків, 21 фото сіткою, кільця, стрілок і «Show more» немає, біографія повна. Перевірка — `yarn test:e2e person` зелений.

## 8. Завершення

- [x] 8.1 🤖 Заміряти HTML `/people/17288` (`curl -s … | wc -c` і `| gzip -9 | wc -c`) з `<noscript>` і без нього, записати в design.md (Risks); понад 15 КБ gzip різниці — спростити рядки в `noscript`. Перевірка — числа в design.md.
- [x] 8.2 🤖 `scripts/check-deploy.ts`: `<title>` людини en / uk, 404 на `/people/abc`, CDN-hit не довше години. Перевірка — `yarn typecheck` зелений і нові рядки у виводі `node scripts/check-deploy.ts http://localhost:3000` після `yarn build && yarn preview`.
- [x] 8.3 🤖 Документація: `CLAUDE.md` — розділ «Сторінка людини»; `migration-master-plan.md` — зміна 10 ✅ з датою, «Trending today» замість «this week», 3.2, 5.5, O11, O16, відкладена перевірка деплою. Перевірка — `git diff` двох файлів.
- [x] 8.4 🤖 Ревізія формату: `scan_classnames`, `scan_cn_order`, `scan_values`, `scan_arrows` зі скіла `tailwind-format`. Перевірка — сканери без зауважень по нових файлах.
- [x] 8.5 🤖 Повна перевірка: `yarn check`, `yarn specs:check`, `yarn test:e2e`. Перевірка — усі три зелені.

Перевірка на продакшні (`check-deploy`) у цю зміну не входить: немає доступу до Netlify. Її записано боргом у master plan (8.3) разом зі змінами 8 і 9.
