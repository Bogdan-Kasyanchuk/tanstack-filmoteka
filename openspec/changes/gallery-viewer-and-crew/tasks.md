## 1. Фундамент

- [x] 1.1 🤖 Перевірити версію канвасу. Якщо вже не `1797590471-7dc2` — перечитати `VideoModal`, `MobileVideoModal`, `PersonGallery` і журнал, записати нову версію в design.md (Context). Перевірка — у design.md актуальна версія; розбіжності виправлені в артефактах або їх немає.
- [x] 1.2 🤖 Додати на канвас «Filmoteka Redesign» дошки модалки фото (рішення користувача 2026-12-18; design.md, D8) — до верстки, щоб вигляд можна було поправити на дошці:
  - `PhotoModal.dc.html` (1440 × 900, «Person — photo modal — desktop») і `MobilePhotoModal.dc.html` (390 × 844, «Person — photo modal — mobile») — за зразком `VideoModal` / `MobileVideoModal`, вміст за D2;
  - `project/canvas.json`: обидві в `boards` праворуч від `PersonGallery` і в `order` одразу після неї; запис у журнал `handoff2`: «ФОТО (gallery-viewer-and-crew): клік по фото галереї — модалка, каркас як у відео, ширина 461, фото 2:3 до 421 × 632, під ним ★ і голоси; кільце гортається свайпом»;
  - перед правкою — `list_files` і `SKILL.md` канвасу; чужих дошок не чіпати.

  Перевірка — обидві дошки й запис є у свіжо прочитаному канвасі, скриншоти дошок показані користувачу, нова версія канвасу — в design.md (Context).
- [x] 1.3 🤖 `useHeroCarousel.move(delta)`, `next` / `previous` — через нього (D1). Тест: крок на +3 і −2, `lastChange: 'user'`. Перевірка — `yarn vitest run src/components/home` зелений без змін наявних тестів.
- [x] 1.4 🤖 `src/components/ui/ModalStepper.tsx` з тестом (D3): лічильник, неактивні стрілки на краях, фокус на протилежній стрілці, коли натиснута стала неактивною; `VideoDialog` переходить на нього. Перевірка — `yarn vitest run src/components/ui src/components/details/VideoDialog.test.tsx` зелений, наявні тести `VideoDialog` без змін.
- [x] 1.5 🤖 `Modal` — `size: 'photo'`; утиліта `photo-frame` в `app.css`; `PHOTO_DIALOG_SIZES` в `imageSizes.ts` і в переліку звірки `tmdbImage.test.ts` (D2). Перевірка — `yarn vitest run src/components/ui/Modal.test.tsx src/lib/tmdbImage.test.ts` зелений.

## 2. Перегляд фото

- [x] 2.1 🤖 `PhotoDialog` + RTL (D2; spec «Photo viewer»): закрита — без картинки; третє з 21 — «3 / 21», ім'я діалогу «Michael Fassbender, photo 3», live-область «Photo 3 of 21»; фото без голосів — без бейджів; на краях неактивні стрілки; `srcset` без `original`. Перевірка — `yarn vitest run src/components/person` зелений.
- [x] 2.2 🤖 `GalleryPhoto` і `PhotoRow`: кнопка-шар після гідратації, `alt` порожній, коли є кнопка, `aria-haspopup="dialog"`, обводка всередину (D4). RTL: кнопка з іменем фото, `onOpen` з номером; `renderToString` — без `<button>`, з `alt`. Перевірка — `yarn vitest run src/components/person` зелений.
- [x] 2.3 🤖 `PhotoRing`: карусель приходить пропом; `aria-hidden` лише на шарі, що крутиться; кнопка центрального фото в похитуваній обгортці; клік по слоту відкриває його фото (D4; spec «Photo ring controls»). RTL: єдина кнопка-фото, після Next — «photo 2» і той самий DOM-елемент; клік по слоту +2 передає його позицію. Перевірка — `yarn vitest run src/components/person` зелений.
- [x] 2.4 🤖 `PhotoGallery`: спільна карусель і `open` (D1), `PhotoDialog` після гідратації, фокус після закриття: кільце — його кнопка, ряд — фото, що відкрило. RTL: відкрити з кільця → Next двічі → закрити → «3 / 21» і фокус на кнопці кільця; відкрити друге фото ряду → Next → закрити → фокус на другому. Перевірка — `yarn vitest run src/components/person` зелений.

## 3. Свайп кільця

- [x] 3.1 🤖 `ringDragStep` — чиста функція «зсув у px, ширина → цілі кроки й залишок» з тестом (D5): ±0.4, ±0.5, ±1, ±2.6 фото; сума кроків і залишку дорівнює зсуву. Перевірка — `yarn vitest run src/components/person` зелений.
- [x] 3.2 🤖 `useRingDrag` з тестом (D5; spec «Photo ring swipe»): рух до 8 px — не перетягування; ліворуч на ширину фото — `move(1)`; менш ніж половина — жодного кроку; відпускання й `pointercancel` обнуляють `offset`; другий палець і права кнопка ігноруються; клік після перетягування гаситься, наступний і клавіатурний — ні. Перевірка — `yarn vitest run src/components/person` зелений.
- [x] 3.3 🤖 Підключити до `PhotoRing`: кут `position + offset`, без переходу й похитування під час руху, `touch-pan-y touch-pinch-zoom`, `select-none`, курсор. RTL: перетягування на ширину фото — «2 / 21» і модалка закрита; стрілки працюють як раніше. Перевірка — `yarn vitest run src/components/person` зелений.

## 4. Crew

- [x] 4.1 🤖 Червоні тести `Crew.test.tsx` за новою вимогою (D6; spec «Cast and crew»): 5 відділів по 5 людей — у DOM 12 рядків і 4 відділи; «Show more» — 25 і 5; «Show less» — знову 12, фокус на кнопці; `renderToString` — решта в `<noscript>`, кожна людина один раз. Тести про `data-fold-mobile` і видимість кнопки лишаються; очікування про людей за межею DOM оновити. Перевірка — `yarn vitest run src/components/details/Crew.test.tsx` падає саме на нових очікуваннях.
- [x] 4.2 🤖 `Crew.tsx`, утиліта `crew-lazy`, спрощена `crew-folded`, правило `[data-collapsible]>noscript` у `NO_SCRIPT_CSS`; коментарі `Crew.tsx`, `Filmography.tsx` («як у Crew») і `__root.tsx` — за новою поведінкою. Перевірка — `yarn vitest run src/components/details src/components/person` зелений.

## 5. e2e

- [x] 5.1 🤖 `tests/e2e/person.spec.ts`, перегляд (spec «Photo viewer»): з клавіатури в кільці й ряду (1024, шість фото), кроки, край, Esc, клік поза вікном, фокус; клік по боковому фото — chromium; модалка вміщується у 1440 × 900, 1280 × 720, 390 × 844, 375 × 667. Наявні очікування `getByRole('img')` у ряду з JS — на кнопки. Перевірка — `yarn test:e2e person` зелений (без запущеного `yarn dev`).
- [x] 5.2 🤖 `person.spec.ts`, свайп (spec «Photo ring swipe»): ліворуч, праворуч з першого, менш ніж половина, клік після свайпу — модалка; вертикальний жест через CDP у chromium прокручує сторінку, лічильник «1 / 21»; `touch-action` сцени; `reduced motion`. Без JS — 21 зображення й жодної кнопки. Перевірка — `yarn test:e2e person` зелений.
- [x] 5.3 🤖 `tests/e2e/details.spec.ts`: Crew `/movies/550` — 11 → 187 → 11 посилань, без `/_serverFn`; видимий згорнутий вигляд — як у чинному тесті; без JS — 187 видимих, без повторів. Заміряти елементи сторінки й посилання Crew до й після на `/movies/550` і записати в design.md (Risks). Перевірка — `yarn test:e2e details` зелений, числа в design.md.

## 6. Завершення

- [x] 6.1 🤖 Ревізія формату: `scan_classnames`, `scan_cn_order`, `scan_values`, `scan_arrows` зі скіла `tailwind-format`. Перевірка — сканери без зауважень по змінених файлах.
- [x] 6.2 🤖 Звірка в браузері на 1440, 1024, 768 і 390: модалка фото проти `PhotoModal` / `MobilePhotoModal`, кільце під час перетягування, розгорнутий Crew і обводка фокуса його рядків, Crew без JS на `lg`; консоль без помилок гідратації. Перевірка — скриншоти; розбіжності виправлені або записані у «Відхилення від дошок»; якщо змінився вигляд модалки — дошки 1.2 оновлені.
- [x] 6.3 👤 Перевірити свайп на телефоні (Safari або Chrome): фото йде за пальцем, сторінка прокручується з кільця, короткий змах не дратує (design.md, Risks). Підказки: 1 — потрібен той самий Wi-Fi; 2 — Vite віддає сервер у мережу прапорцем [`--host`](https://vite.dev/config/server-options.html#server-host); 3 — `yarn dev --host` і адреса «Network» з термінала + `/people/17288`. Перевірка — відповідь користувача; незручність — окреме рішення.
- [x] 6.4 🤖 Документація: `.claude/rules/page-person.md` (модалка, кнопка-шар, свайп), `.claude/rules/page-details.md` (Crew, `ModalStepper`), `CLAUDE.md` — лише якщо змінився перелік UI kit; `migration-master-plan.md` — 10а ✅ з датою, O12 і O16. Перевірка — `git diff` цих файлів.
- [ ] 6.5 🤖 Повна перевірка: `yarn check`, `yarn specs:check`, `yarn test:e2e`. Перевірка — усі три зелені.

Перевірка деплою не додається: адреси, заголовки й дані ті самі. Борг `check-deploy` змін 8–10 лишається в master plan.
