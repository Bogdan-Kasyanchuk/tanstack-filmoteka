## 1. Фундамент: токени, повідомлення, іконки

- [x] 1.1 🤖 Перед стартом перечитати журнал і дошки з proposal (канвас міг змінитися після `1797240528-36ba`). Якщо версія нова — записати її в design.md (Context) і звірити розбіжності. Перевірка — у design.md актуальна версія канвасу, розбіжності або виправлені в артефактах, або їх немає.
- [x] 1.2 🤖 Токени теми (D11):
  - `--text-104`, `--text-168` в `app.css` і `cn.ts`;
  - тіні `poster`, `poster-lit`, `lamp`;
  - анімації `shimmer`, `reel`, `progress`, `drift`, `film` з `@keyframes`;
  - `@utility card-grid`, `@utility poster-lit`;
  - глобальне `prefers-reduced-motion` і `scroll-padding-top` у `@layer base`.

  Тест `cn.test.ts` доповнити новими розмірами тексту. Перевірка — `yarn vitest run src/lib/cn.test.ts` зелений; `yarn check` зелений.
- [x] 1.3 🤖 Повідомлення за D10:
  - нові ключі в `messages/{en,uk}.json`;
  - змінені `nav_people` (en), `status_loading`, `page_not_found_description` (en);
  - видалити `status_error_message`.

  Перевірка — `messages.test.ts` зелений; `grep -r status_error_message src` порожній; `yarn check` зелений.
- [x] 1.4 🤖 Іконки `src/components/icons/` (D8) — inline SVG з дошок, `currentColor`, `aria-hidden`, розмір пропсом. Перевірка — `yarn typecheck` зелений; RTL-смоук: кожна іконка рендерить `<svg aria-hidden="true">`.

## 2. Чисті функції

- [x] 2.1 🤖 Червоні тести `src/lib/tmdbImage.test.ts` (D6, spec ui-kit «TMDB images sized by kind»):
  - `tmdbSrcSet('poster', '/a.jpg')` — рівно 6 кандидатів `w92…w780` з `https://image.tmdb.org/t/p`;
  - у жодного типу немає `original`;
  - бекдроп — максимум `w1280`;
  - профіль — `h632 421w`;
  - `tmdbSrc` — середній розмір;
  - `tmdbPreloadLink` — `rel`, `as`, `imageSrcSet`, `imageSizes`, `fetchPriority: 'high'`.

  Перевірка — тест червоний через відсутній модуль.
- [x] 2.2 🤖 `src/lib/tmdbImage.ts` і `src/lib/imageSizes.ts` (`CARD_GRID_SIZES` та ін. з `breakpoints.ts`, тест звіряє числа). Перевірка — тести 2.1 зелені; `yarn check` зелений.
- [x] 2.3 🤖 Тест і `src/lib/initials.ts`: «Hoyeon» → «H», «Benedict Timothy Carlton Cumberbatch» → «BC», «  » → «», кирилиця «Ольга Куриленко» → «ОК». Перевірка — `yarn vitest run src/lib/initials.test.ts` зелений.
- [x] 2.4 🤖 Червоні тести `src/lib/pagination.test.ts` за сценаріями spec ui-kit «Pagination» (D9):
  - 7 слотів: 1/65, 4/65, 5/65, 30/65, 62/65, 65/65;
  - 5 слотів: 1/65, 3/65, 30/65, 65/65;
  - `total <= slots` — усі сторінки;
  - `total = 1` → `[1]`;
  - жодного набору довшого за `slots`, жодних двох `'ellipsis'` поспіль, перша й остання сторінки завжди є.

  Перевірка — тест червоний через відсутній модуль.
- [x] 2.5 🤖 `src/lib/pagination.ts` — `paginationItems(current, total, slots)`. Перевірка — тести 2.4 зелені; `yarn check` зелений.

## 3. Примітиви UI kit

- [x] 3.1 🤖 Червоні RTL-тести `src/components/ui/*.test.tsx`:
  - `Button` у стані `loading` — `disabled`, `aria-busy`, текст на місці;
  - `ButtonLink` — `<a>` з `href` поточною мовою (`renderAtUrl(…, '/uk')` → `/uk`);
  - `IconButton` — доступне ім'я з `label`;
  - `Badge` / `ImageBadge` — тон через `data-tone`;
  - `Breadcrumbs` на `/uk/movies` — `nav` з іменем «Навігаційний ланцюжок», «Головна» → `/uk`, остання без посилання з `aria-current="page"`;
  - `PageHeading` — один `h1`.

  Перевірка — тести червоні через відсутні модулі.
- [x] 3.2 🤖 `Button`, `ButtonLink`, `buttonClasses`, `IconButton`, `IconLink`, `Badge`, `ImageBadge`, `Spinner`, `Skeleton`, `Breadcrumbs`, `PageHeading` за D8 і дошкою UI kit (стани hover / pressed / focus / disabled з журналу).
  - Класи — за скілом `tailwind-format`.

  Перевірка:
  - тести 3.1 зелені;
  - `node .claude/skills/tailwind-format/scripts/scan_classnames.mjs src` і `scan_values.mjs src` без зауважень;
  - `yarn check` зелений.

## 4. Картинки й картки

- [x] 4.1 🤖 Червоні RTL-тести `TmdbImage` і карток за spec ui-kit «Media card», «Person cards», «Mixed lists», «Card grid»:
  - `TmdbImage` без `priority` — `loading="lazy"`;
  - `TmdbImage` бекдропа — `fetchpriority="low"`;
  - `TmdbImage` з `priority` — `eager` + `high`;
  - без `path` — нічого;
  - `MediaCard`:
    - доступне ім'я містить назву рівно раз;
    - `alt=""`;
    - «Movie · 2026» / «Фільм · 2026»;
    - «8.0» / «8,0» з іменем «Rating»;
    - без голосів — без рейтингу;
    - без дати — «TV»;
    - «18+»;
    - без постера — заглушка з назвою й без `<img>`;
    - `href` з `/uk`;
  - `PersonCard` — «Персона · Акторська гра», ініціали без фото, ім'я в доступному імені один раз;
  - `MultiCard` — правильна картка за `media`;
  - фільм і серіал з однаковим id мають різні посилання.

  Дані — з фікстур TMDB через схеми, а не вигадані. Перевірка — тести червоні.
- [x] 4.2 🤖 `TmdbImage` (D6), `MediaCard`, `PersonCard`, `PersonTile`, `MultiCard`, `CardGrid`, `CardGridSkeleton` (D7): hover з нахилом `motion-safe`, рамка лампи, фокус. Перевірка — тести 4.1 зелені; `scan_*` без зауважень; `yarn check` зелений.

## 5. Роути-заглушки

- [x] 5.1 🤖 Заглушки `/movies`, `/movies/$id`, `/tv-shows`, `/tv-shows/$id`, `/people`, `/people/$id`, `/search` (D2) — лише `component` з `PageHeading`, у коментарі — яка зміна її наповнить і що туди не класти (`loader`, `validateSearch`, `head` — 👤 зміни 5). Перевірка — `yarn typecheck` зелений; `curl -s localhost:3000/uk/movies | grep 'Фільми'`.

## 6. Shell

- [x] 6.1 🤖 Червоні e2e `tests/e2e/shell.spec.ts` за spec app-shell і змінами i18n:
  - банер, `main`, футер з атрибуцією на `/` і `/this-page-does-not-exist` (без JS теж);
  - лого на `/uk/movies` → `/uk`;
  - `aria-current` на `/movies?type=top_rated&page=3`, `/uk/movies?type=top_rated`, `/uk/movies/550`;
  - клік «Фільми» на `/uk/movies?type=top_rated` → `/uk/movies`;
  - на 390×844 меню приховане, таб-бар з Home / Movies / TV / People, на `/` поточний Home;
  - 404 без `aria-current`;
  - Tab по хедеру — обводка фокусу (`outline-style` не `none`) на кожному елементі;
  - «нагору» на desktop прихована вгорі, видима після прокрутки, повертає на початок;
  - перемикач мови на `/uk/this-page-does-not-exist` → `/this-page-does-not-exist`;
  - `/uk` без JS — меню, доступні імена й атрибуція українською.

  Перевірка — `yarn test:e2e shell` червоний на відсутніх елементах, а не на синтаксисі.
- [x] 6.2 🤖 `src/components/shell/`: `navItems.ts`, `Header`, `TabBar`, `Footer`, `ScrollToTop` + `TopSentinel` (D12), `ProgressBar` (D4).
  - `LocaleSwitcher` переїжджає в `Header`;
  - `RootDocument` у `__root.tsx` збирає shell за D1;
  - активність — `<Link activeOptions>` (D3);
  - кнопка пошуку — `IconLink` на `/search` з `m.a11y_search_open()`;
  - на mobile `padding-bottom` під таб-бар і `env(safe-area-inset-bottom)`.

  Перевірка:
  - e2e 6.1 зелені в chromium, webkit і mobile;
  - `yarn test:e2e i18n document` зелені (перемикач у хедері, `lang`, `og:url`);
  - `yarn check` зелений.
- [x] 6.3 🤖 Unit-тест `ProgressBar` (RTL з роутером у стані pending: лінія є, `aria-hidden`; idle — немає). e2e у `shell.spec.ts`: перехід з `/e2e-titled` на `/` з `page.route('**/_serverFn/**')`, що затримує відповідь на 2 с — під хедером видно лінію, після відповіді її немає. Перевірка — обидва тести зелені.

## 7. Сторінки станів

- [x] 7.1 🤖 Червоні e2e `tests/e2e/states.spec.ts` за spec app-shell «Loading page», «Not-found page», «Error page»:
  - `/this-page-does-not-exist` — 404, «404», «Sorry, we could not find this page.», «Back to home page» → `/`;
  - uk-версія — тексти українською, кнопка → `/uk`, бейдж «ПОМИЛКА»;
  - клієнтський перехід `/e2e-titled` → `/e2e-missing` показує сторінку «не знайдено», а не помилки;
  - `_serverFn` відповідає 500 (двічі — клієнт робить один повтор) при переході на `/` — сторінка помилки без технічних подробиць;
  - після зняття перехоплення «Try again» робить новий запит (лічильник запитів `_serverFn` зростає) і показує список;
  - помилка на uk — українською;
  - затримка `_serverFn` 2 с — «Loading…» (uk «Завантаження…») і 5 скелетонів, потім сторінка;
  - `emulateMedia({ reducedMotion: 'reduce' })` — на 404 у декору `animation-name: none`.

  Перевірка — `yarn test:e2e states` червоний на відсутніх сторінках.
- [x] 7.2 🤖 `src/routes/e2e-missing.tsx` (D5) і посилання на нього з `e2e-titled`. Перевірка — `curl -s -o /dev/null -w '%{http_code}' localhost:3000/e2e-missing` → `404`.
- [x] 7.3 🤖 `ReelBackdrop`, `NotFoundPage`, `ErrorPage` («Try again» за D5), `PendingPage`. Підключити:
  - `notFoundComponent`, `errorComponent` у корені;
  - `defaultNotFoundComponent`, `defaultErrorComponent`, `defaultPendingComponent` у `createRouter`.

  Перевірка — e2e 7.1 зелені в усіх трьох проектах Playwright; `yarn check` зелений.

## 8. Пагінація (навчальний блок)

- [x] 8.1 🤖 Червоний RTL-тест `src/components/ui/Pagination.test.tsx` за spec ui-kit «Pagination», через `renderAtUrl`:
  - `nav` з іменем «Pagination» / «Пагінація»;
  - на `/movies?type=popular` (page 1 з 65) — номери desktop «1 2 3 4 5 … 65», mobile «1 2 3 … 65», поточна 1 з `aria-current`, «Previous page» не посилання, «Next page» → `/movies?type=popular&page=2`;
  - на `/uk/movies?type=popular&page=3` посилання «1» → `/uk/movies?type=popular` (без `page`);
  - 30 з 65 — «1 … 29 30 31 … 65»;
  - 65 з 65 — «Next page» не посилання;
  - «…» з `aria-hidden` і не посилання;
  - `totalPages = 1` — нічого.

  Обидва набори — в DOM, тест розрізняє їх за контейнером. Перевірка — тест червоний через відсутній компонент, а не через помилку в самому тесті.
- [x] 8.2 👤 Написати `src/components/ui/Pagination.tsx` — `{ page, totalPages }`, номери з `paginationItems` (2.5), посилання — `<Link>` роутера, що змінює лише `page` у search params.

  Підказки:
  1. **Напрям.** Компонент не знає, на якій він сторінці і які в неї фільтри — і не мусить. Посилання будується «від поточної адреси»: та сама сторінка, ті самі search params, інший `page`. Номери й «…» уже рахує `paginationItems`; тобі лишається перетворити масив на розмітку двічі (7 і 5 слотів) і сховати один із наборів CSS-ом.
  2. **API.** `<Link to="." search={ prev => ({ ...prev, page: … }) }>` — документація Router → Guide → «Search Params» → «Writing Search Params» (розділ про `search` функцією) і «Navigation» → «Relative routing» (`to="."`). Ключ зі значенням `undefined` роутер викидає з адреси — так page 1 стає адресою без `page`. Іконки — `ChevronLeft` / `ChevronRight` з `@/components/icons`, класи кнопок — з дошки UI kit «Pagination» (40, `rounded-12`, поточна — `bg-lamp text-lamp-ink`). Набори: `hidden md:flex` і `md:hidden`.
  3. **Майже код.**

     ```tsx
     const link = (page: number) => (
         <Link to="." search={ (prev: Record<string, unknown>) => ({ ...prev, page: page === 1 ? undefined : page }) }>
             { page }
         </Link>
     );

     const renderItems = (slots: 5 | 7) => paginationItems(props.page, props.totalPages, slots).map((item, index) => (
         item === 'ellipsis'
             ? <li key={ `e${ index }` } aria-hidden="true">…</li>
             : <li key={ item }>{ link(item) }</li>
     ));
     ```

     Стрілки: якщо `props.page > 1` — `<Link>` на `page - 1` з `aria-label={ m.a11y_previous_page() }`, інакше `<span aria-hidden="true">` з приглушеною іконкою. Поточну сторінку `<Link>` позначає `aria-current="page"` сам, але за замовчуванням search порівнюється **частково**: `{ type }` посилання «1» — частина `{ type, page: 30 }`, тож «1» було б поточним на кожній сторінці. Потрібно `activeOptions={ { exact: true } }` — повна рівність шляху й search (`undefined` ігнорується). Тест 8.1 це ловить (виправлено на рев'ю 8.3: перша версія підказки помилялась).

  Перевірка — тест 8.1 зелений; `scan_classnames` і `scan_arrows` без зауважень; `yarn check` зелений.
- [x] 8.3 🤖 Рев'ю 👤 8.2:
  - spec-сценарії;
  - формат за скілом `tailwind-format`;
  - доступність (`aria-current`, `aria-hidden`, імена стрілок);
  - розбіжність SSR / гідратації на `/movies?page=3` у консолі e2e.

  Підсумок (14.12.2026): користувач написав каркас (номери з `paginationItems`, `<Link to=".">`), рев'ю дало 7 зауважень — `nav`, порядок наборів, стрілки, `totalPages <= 1`, `activeOptions.exact`, `cn([…])`, стилі дошки; на прохання користувача їх дописав Claude. Гідратація на `/uk/movies?type=popular&page=3` (тимчасово в заглушці `/movies`) — без помилок і попереджень у chromium, webkit, mobile.

  Зауваження — списком у чаті, правки робить користувач. Перевірка — користувач підтвердив, що зауважень не лишилося.

## 9. Заглушка головної на картках

- [x] 9.1 🤖 `src/routes/index.tsx`:
  - замість списку назв — `CardGrid` з 20 `MediaCard` (`data-testid="popular-movies"` на сітці), перший ряд — `priority`;
  - перемикач мови прибрати (він у хедері);
  - h1 — через `PageHeading` без крихт або як є (рішення — найменша зміна e2e).

  Оновити `data.spec.ts` / `i18n.spec.ts`, якщо селектори зміняться. Перевірка — `yarn test:e2e` зелений повністю (з зупиненим власним `yarn dev`, CLAUDE.md).

## 10. Звірка й завершення

- [x] 10.1 🤖 Візуальна звірка з дошками на 1440 і 390: `/`, `/movies`, `/this-page-does-not-exist`, сторінка помилки, сторінка завантаження — скриншоти Playwright проти `Movies`, `MobileMovies`, `NotFound`, `MobileNotFound`, `Error`, `MobileError`, `Loading`, `MobileLoading`. Розбіжності — або виправити, або дописати в design.md «Відхилення від дошок» з причиною. Перевірка — список розбіжностей порожній або кожна пояснена в design.md.
- [x] 10.2 🤖 Ревізія скриптами `tailwind-format` (`scan_classnames`, `scan_cn_order`, `scan_values`, `scan_arrows`) по `src`, CLAUDE.md — розділ про компоненти shell і UI kit (де живуть, правило «сторінки не пишуть своїх карток»), реєстр master plan — позначки ✅ для 1.2, 1.4, 4.2, 4.3, 6.3, 8.1, 9.2, 9.3, O9, O11–O14, O18 з датою. Перевірка — скрипти без зауважень; `yarn check` зелений; `yarn test:e2e` зелений.
- [x] 10.3 🤖 Деплой на preview / `develop` і `node scripts/check-deploy.ts <url>`; вручну — `/uk/this-page-does-not-exist` віддає 404 з хедером, у Network постери з `image.tmdb.org` без `original`. Перевірка — скрипт зелений, спостереження збігаються.
