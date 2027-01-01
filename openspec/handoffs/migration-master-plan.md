# Migration master plan — next-filmoteka → TanStack Start

Знімок на 2026-12-09. Порядок змін, реєстр багів старого проекту й реєстр
оптимізацій. Документ поза схемою OpenSpec; конвенції — у
`openspec/config.yaml`.

**Дерева, які порівнювалися:**
- старий проект `next-filmoteka` (`/Users/bohdankasiancuk/Documents/Projects/next-filmoteka`). Шляхи нижче без префікса — від його `src/`;
- канвас редизайну «Filmoteka Redesign», версія `1796818515-05fd` (правки 9.12).

## Рішення, погоджені з користувачем

| Питання | Рішення |
|---|---|
| Хто пише код | Гібрид: 🤖 каркас, дані, i18n, рутинна верстка; 👤 ключові патерни TanStack і R3F (тест + підказки + рев'ю) |
| i18n | Paraglide JS, en без префікса, uk — `/uk` |
| 3D | Дві сцени на three.js: 15 → 18 (спершу було шість; рішення 2026-12-18, 2026-12-22). 13 і 14 — на CSS, 16 і 17 скасовано |
| Пакетний менеджер | Yarn 4 |
| Каруселі | CSS scroll-snap + стрілки (`scrollBy`), стан стрілок через `IntersectionObserver`; без `scrollend`/`scrollsnapchange`/`::scroll-button()` |

## Рішення Claude (можна оскаржити)

| Тема | Рішення | Чому |
|---|---|---|
| Дані | `createServerFn` + zod на кожен ендпоінт; `queryOptions` + `loader(ensureQueryData)`; `@tanstack/react-router-ssr-query` | ключ на сервері без allow-list'а, валідація вбудована |
| URL | `page`/`type`/`query`/`adult` — search params з `validateSearch` і дефолтами | одна адреса page 1, невалідний `type` → 404 |
| Кеш | `Cache-Control`/`s-maxage` на відповідях (CDN Netlify) + `staleTime` у `queryOptions` з однієї таблиці | заміна ISR, одна модель свіжості |
| Деплой | Netlify з першої зміни | як зараз |
| Тести | Vitest + RTL + MSW; Playwright | Vite-рідне |
| Модалки й попапи | `<dialog>`; попап компанії — `popover` + `@floating-ui/dom` (anchor positioning у Firefox немає) | без Radix |
| Read more | `line-clamp` + перемикач | без react-truncate |
| Хуки | без `@mantine/hooks` | залежність заради 6 хуків |
| Іконки | inline SVG / `<symbol>`-спрайт, `currentColor` | |
| Відео | фасад-превʼю, iframe `youtube-nocookie` по кліку | 0.5–1 MB JS на кожен iframe |
| Movie vs TV | один медіа-модуль з конфігом `media` | ~2500 рядків дубля в старому |
| Типи | zod-схеми з реальною nullable-ністю + `.transform()` у view model; `noUncheckedIndexedAccess`; валідований env | |
| Шрифти | `@fontsource-variable/manrope` + `@fontsource/fira-sans-extra-condensed` | self-host |
| Текстури 3D | постери з `image.tmdb.org` напряму (CORS `*` перевірено 2026-12-09), `w342` | |

## План змін

Кожна зміна проходить цикл: `/opsx:propose` → рев'ю → `/opsx:apply` → `yarn check` зелений → `/opsx:archive`. Між змінами — коміт.

**Кожна зміна — у своїй вітці.**
- Вітку створюють від `develop` перед `/opsx:propose`. Назва вітки — назва зміни: `app-shell-design-system`.
- У вітці живе весь цикл: пропозиція, реалізація, архів.
- Зміна потрапляє в `develop` через PR. Наступна зміна починається з оновленого `develop` після злиття.

### Фаза A — фундамент

1. **`bootstrap-project`** — scaffold Start, TS strict, ESLint 9 flat, Tailwind v4 + `@theme` Projector light, шрифти, Vitest/RTL/MSW, Playwright, Netlify, env, CLAUDE.md, скіли `specs-check` + `tailwind-format` зі скриптами.
   - 👤 Перший роут і `head()` у `__root.tsx`.
2. **`tmdb-data-layer`** — zod-схеми + трансформація на сервері, `fetchTmdb` (таймаут, `TmdbError`, 404 → `notFound()`), server fn усіх ендпоінтів (+ episode, `movie/popular`, лічильники пошуку), `queryOptions`, фікстури.
   - 👤 `getMediaList` + `mediaListQueryOptions` (у першій редакції — `getMovies`; один медіа-модуль для Movie і TV, погоджено 2026-12-11).
   - 👤 (обліковий запис) Сайт на Netlify, `TMDB_API_KEY` і `APP_URL`, перший preview-деплой (перенесено з `bootstrap-project`, 8.2); перевірка — `robots.txt` дає `Disallow: /`, `<title>` на `/` — `Filmoteka`, на preview працює хоча б один запит до TMDB.
3. **`i18n-routing`** — Paraglide, `rewrite` роутера, перенесення 151 повідомлення, Intl-хелпери, `useTmdbLabels`.
   - 👤 Перемикач мови.
   - ✅ (2026-12-14) `og:url` (паритет зі старим `generateMetaTags.ts`: `getPathname({ locale, href })`) — публічна адреса з префіксом мови після `rewrite`; у `bootstrap-project` свідомо не робили, бо дочірні `head()` не мають `appUrl`, а кореневий `og:url` = головна на всіх сторінках.
4. **`app-shell-design-system`** — хедер, меню, таб-бар, футер, `ProgressBar`, примітиви UI kit, `TmdbImage`, картки, сторінки 404/Error/Loading.
   - 👤 Pagination.

### Фаза B — сторінки (плоскі; 3D-місця з першого дня мають статичний fallback)

5. **`page-lists`** — Movies, TV shows, People, Trending.
   - 👤 Роут Movies (`validateSearch` + `loaderDeps` + `loader` + `head`).
   - Trending — один роут `/trending?time=day|week` замість `/trending/$time` (page-lists, design.md D1): період — такий самий фільтр, як тип.
6. **`page-home`** ✅ (2026-12-15) — hero (плоский fallback), ряди Trending today / people / this week.
   - 👤 Стан поточного постера hero — `useHeroCarousel` ✅.
7. **`page-movie-tv-details`** ✅ (2026-12-16) — hero, статистика, факти, Overview, таби секцій, Cast, Crew за відділами, Videos-фасад, Reviews, Production companies + попап, Creators, Networks, Seasons, Trending today.
   - 👤 Паралельний `loader` (рішення 2026-12-15 замість стрімінгу другорядних блоків — design.md D2) ✅ (2026-12-16).
8. **`page-similar`** ✅ (2026-12-17) — Similar movies і Similar TV: крихти з назвою, картка тайтлу, h1, сітка з пагінацією; 404 на тайтл без схожих.
   - Роути лишились невкладеними (`$id_`): деталі спільні зі сторінкою деталей через кеш Query (design.md D3).
   - 👤 Роут Similar movies (`validateSearch` + паралельний `loader` з `notFound()` за даними + `head` з `loaderData` і `match.search`) ✅ (2026-12-17).
9. **`page-season-episode-modal`** ✅ (2026-12-17) — сторінка сезону (hero, сітка карток епізодів) і модалка епізоду в адресі (`?episode`): кроки між епізодами, таби Overview / Cast & crew / Media, відео на місці прев'ю; з сервера й без JS.
   - `Modal` став високим (`tall`), відкритим з SSR і закривається без JS (`<form method="dialog">`).
   - 👤 Роут сезону (`validateSearch` з необов'язковим `episode` + паралельний `loader` + `head` з назвою епізоду) ✅ (2026-12-17).
   - Навігація модалки в історії (`useEpisodeNavigation`: push з позначкою в `HistoryState`, кроки — replace, закриття — `back()` або replace) ✅ (2026-12-17) — 👤-задачу на прохання користувача дописав Claude.
10. **`page-person`** ✅ (2026-12-18) — hero, Biography і факти, фільмографія за справжніми відділами (12 рядків + «Show more»), галерея (ряд чи CSS-3D-кільце за шириною), Trending today (люди дня, як на дошках; у плані було «this week»).
   - Плоскі списки `Filmography` — fallback карти кар'єри зі зміни 15: сцена стане між h2 і списками.
10а. **`gallery-viewer-and-crew`** ✅ (2026-12-18; рішення користувача того ж дня) — невелика зміна після архіву `page-person`, до `search`. Номер з літерою, щоб не зсувати 11–19: на них посилаються design.md і коментарі в коді.
   - **Перегляд фото в модалці** — клік по фото галереї, і в ряду, і в кільці; за зразком модалки відео (`VideoDialog`): той самий `Modal`, у шапці ← «N / M» → (на краях неактивні) і «Close», Esc, клік поза вікном, повернення фокуса. Фото — через `TmdbImage` з ширин `profile`, без `original`.
   - **Клавіатура й закриття** (рішення користувача 2026-12-18): у кільці кнопка — лише центральне фото (зараз усі `aria-hidden` і не у фокусі), до решти доходять стрілками; після закриття модалки кільце стає на фото, яке дивилися останнім, і фокус — на ньому.
   - **Свайп кільця** — pointer-події пальцем і мишею над тією самою `position` з `useHeroCarousel`, прилипання до найближчого фото; перетягування не відкриває модалку, вертикальний скрол сторінки не ламається. Кільце лишається на CSS, без three.js.
   - **Crew на деталях** — у DOM перші 4 відділи по 3 людини, решту монтує «Show more» (`content-visibility`), без JS — у `<noscript>`, як `Filmography`. Змінило вимогу «Cast and crew» (media-details-page): доти всі люди були в розмітці, приховані стилями. Замір dev-HTML до зміни: Avatar — 986 посилань, 82 % елементів сторінки; Endgame — 592, 63 %; Fight Club — 187, 50 %. Після неї Fight Club — 11 посилань, елементів на сторінці 2723 → 1474.
11. **`search`** ✅ (2026-12-18) — сторінка `/search` (стан — в адресі, пошук під час набору, без JS — форма) і попап пошуку в хедері (тренди, прев'ю з лічильниками).
    - 🤖 Попап пошуку в `<dialog>` ✅ (2026-12-18) — за планом був 👤, рішення користувача 2026-12-18.

### Фаза C — 3D

**Порядок:** 12 → 13 → 15 → 18; 14 (CSS) від three.js не залежить (рішення користувача 2026-12-18). Номери скасованих змін не перевикористовувати.

Спільні вимоги до кожної сцени на three.js виконує обгортка `<Scene fallback>` (зміна 12, `.claude/rules/scenes.md`): `lazy`, статичний fallback = LCP, `prefers-reduced-motion`, `dpr={[1,1.5]}`, пауза поза viewport. Без `<ClientOnly>`: сервер і гідратація й так бачать плоску версію.

12. **`r3f-foundation`** ✅ (2026-12-21) — залежності, обгортка `Scene`, `useReducedMotion`, детекція слабкого GPU, смоук із WebGL.
    - `useReducedMotion` (і `useInView`, `useDocumentVisible`) уже є — `src/lib/hooks/` (page-home): перевикористати, не писати заново.
    - Playwright WebKit на macOS не рендерить `preserve-3d` (page-home, design.md Risks) — WebGL-смоук у WebKit перевірити окремо.
    - 🤖 «Hello poster» (рішення користувача 2026-12-21; був 👤) — на тестовому роуті `/e2e-scene`.
13. **`3d-home-poster-ring`** ✅ (2026-12-22) — **на сайті лишилось CSS-кільце** (рішення користувача 2026-12-22): поруч зі сценою помітної різниці немає, а сцена коштує 242 KB gzip.
    - Кільце hero дістало жести: клік по постеру, перетягування мишею й пальцем (`useRingDrag`, спільний з кільцем фото). Додано зерно плівки.
    - 3D-двійник `PosterRingScene` — на `/e2e-ring`, зразок для 15 і 18: `damp` від `delta`, `SpotLight` з `target`, кліки по мешах, текстури в `<Suspense>`.
    - `SceneCanvas` міряє частоту кадрів (drei `PerformanceMonitor`, поріг 25) і повертає плоску версію. Поріг перевірено в 18 на Samsung M33 5G; слабкий пристрій — у боргах після зміни 19.
14. **`poster-tilt`** ✅ (2026-12-21; було `3d-depth-poster`) — **на CSS, без three.js** (рішення користувача 2026-12-18): сторінки деталей найважчі на сайті, а `HeroPoster` уже має товщину, похитування й відблиск.
    - Нахил за курсором, на телефоні — за гіроскопом; без руху — як зараз (`animate-tilt`), з reduced motion постер стоїть.
    - Бекдропа на площині й відображення не робити: на дошках сторінок їх немає.
    - Поширено на сезон і людину: той самий `HeroPoster`. На iPhone дозвіл на датчик просить дотик до постера.
    - Перевірка на справжніх iPhone та Android (напрям, пороги 2° / 3 s / 20°, запит дозволу) — у боргах після зміни 19: потрібен HTTPS, а Netlify недоступний (зміни 8–11). Список — `openspec/changes/archive/2026-12-21-poster-tilt/tasks.md`, 4.3.
15. **`3d-person-constellation`** ✅ (2026-12-22) — перша 3D-сцена на сторінці сайту, усе писав Claude (рішення користувача 2026-12-22).
    - Панель над списками `Filmography`, як на дошках Person / MobilePerson (400 / 290 px), а не окрема вкладка. Сегменти — справжні відділи людини (`filmographyGroups`), головний перший, а не лише Acting / Producing.
    - Плоска SVG-карта в HTML сервера, сцена — на тих самих місцях (`careerMapLayout.ts`). `<instancedMesh>` замість drei `Instances`: зірок бувають сотні.
    - `<Scene still>` — кадри лише від дій користувача. Чанк 261 KB gzip.
    - Справжній Safari і телефон перевірив користувач (2026-12-22).
16. ~~`3d-season-film-strip`~~ — скасовано (2026-12-18): у дизайні сторінка сезону «без плівки», на її місці — сітка карток епізодів.
17. ~~`3d-reel-loader`~~ — скасовано (2026-12-18): CSS-версія `PendingPage` уже збігається з дошкою Loading, а three.js може вантажитися довше за саму сторінку.
18. **`3d-404-lost-reel`** ✅ (2026-12-22).
    - `@react-three/rapier` на справжній 404, усе писав Claude (рішення користувача 2026-12-22). 1.04 MB gzip, лише на 404 після `load`.
    - Нове для всіх сцен: сцена, що сама приходить у спокій, далі не малює кадрів; рішення «надто повільно» — справді за ~3 с (було 4).
    - Поріг 25 кадрів/с перевірено на Samsung M33 5G зі штучним навантаженням: 21 кадр/с — плоска версія за 2.7 s, 34 — сцена лишається.

### Фаза D

19. **`polish-a11y-perf`** (2026-12-23) — контраст тексту, зокрема поверх картинок, «Skip to content» і оголошення переходу між сторінками, легший код (3D −43 KB, спільний −17 KB gzip), бюджети й аудит WCAG 2.2 AA в e2e, README.
    - Нестабільні тести «hero carousel»: причина — холодний dev-сервер, а не `page.clock`; тепер його прогріває проєкт `warmup`.
    - Лишилося нестабільним під навантаженням (і до зміни так само, ~1 з 12): `lost-reel.spec.ts` «beside the posters it scrolls the page», проєкт mobile.

### Борги після плану

- ✅ (2027-01-01) `check-deploy` на продакшні для змін 8–19: усі перевірки пройшли. Netlify падав з `ERR_REQUIRE_ESM`, бо three.js потрапляв у серверну функцію; виправлено в `cc7884d`.
- ✅ (2027-01-01, перевірив користувач) Нахил постера за гіроскопом на справжніх iPhone та Android: працює. Список перевірок — `openspec/changes/archive/2026-12-21-poster-tilt/tasks.md`, 4.3.
- ✅ (2027-01-01, перевірив користувач) 3D-сцени на слабкому телефоні (рівня Galaxy A12): працюють.

## Реєстр багів старого проекту

Позначки: ✔ — простежено в коді, ? — підозра; H/M/L — впевненість. Колонка «Зміна» — номер із плану. ✅ у колонці «Зміна» — частину цієї зміни закрито (з датою).

### 1. Роутинг, пагінація, фільтри

| # | Баг | Де | Зміна |
|---|---|---|---|
| 1.1 | ✔H `?type=` не валідується: `/movies?type=550` → 500 (деталі фільму замість списку), `?type=550/similar` показує similar як «Movies»; на TV `?type=1399/season/1` ще й колізія query key із сезоном; `generateMetadata` підписує невідомий type як «Upcoming»/«Top rated» | `app/[locale]/movies/[[...page]]/page.tsx:68,82`, TV — те саме | 5 ✅ (2026-12-14): `validateSearch` зі схемою переліку + `onError` → 404 (SSR і клієнтський перехід), e2e `lists.spec.ts` |
| 1.2 | ✔H Page 1 має дві адреси (`/movies` і `/movies/page/1`); пагінація, фільтри й пошук пушать `/page/1` | `components/app/Pagination/Pagination.tsx:22-26`, усі `Filter.tsx`, `Search.tsx:35` | 4 ✅ (2026-12-14): `Pagination` — page 1 без `page`, решта search params незмінні; 5 ✅ (2026-12-14): фільтри (`SearchParamTabs`) скидають `page`, `stripSearchParams` прибирає значення за замовчуванням; 11 — пошук |
| 1.3 | ✔L Пошук за межами сторінок показує «No results» замість 404 і без пагінації назад | `search/[[...page]]/page.tsx` | 11 ✅ (2026-12-18): `ensurePageInRange` → 404, e2e |
| 1.4 | ✔M Пункт меню на поточній сторінці disabled лише в uk (порівняння з `/${locale}${href}`): на `/uk/movies?type=top_rated` не скинути фільтр | `Header/components/Navigation/Navigation.tsx:110` | 4 ✅ (2026-12-14): `<Link activeOptions>` дає `aria-current` в обох мовах, поточний пункт лишається посиланням — скидає фільтр |
| 1.5 | ✔L Метадані списків однакові для всіх сторінок і type | усі `generateMetadata` списків | 5 ✅ (2026-12-14): `head()` з `match.search` — «Movies: Top rated, page 2», опис = підзаголовок списку |

### 2. Пошук

| # | Баг | Де | Зміна |
|---|---|---|---|
| 2.1 | ✔H Поле пошуку не стежить за URL: Back/Forward лишає старий текст | `search/components/Search.tsx:21` | 11 ✅ (2026-12-18): `useSearchTerm` відрізняє чужу навігацію від власної; Back/Forward — e2e |
| 2.2 | ✔M Кожна пауза під час набору — новий запис в історії (`push` замість `replace`) | `Search.tsx:38` | 11 ✅ (2026-12-18): набір — `replace`, історія без проміжних запитів; e2e |
| 2.3 | ✔H Порожній пошук робить запит до TMDB і показує «No results» до того, як користувач щось набрав | `search/[[...page]]/page.tsx:54-66`, `Content.tsx:61` | 11 ✅ (2026-12-18): без запиту — «Start your search», `loader` у TMDB не ходить |
| 2.4 | ✔M Без `trim` і без мінімальної довжини на сторінці (у попапі — 3, але пробіли проходять) | `Search.tsx:29`, `Navigation.tsx:84-85` | 11 ✅ (2026-12-18): `activeQuery` — одне правило (3 символи без крайніх пробілів) для роуту, поля й попапа |
| 2.5 | ✔M Пошук із хедера — нативний GET-form: повне перезавантаження, кеш втрачається | `Navigation.tsx:74-75` | 11 ✅ (2026-12-18): попап — перехід роутера; форма — лише без JS |
| 2.6 | ?L Клік по фільтру під час debounce — дві навігації | `search/components/Filter/Filter.tsx:52-60` | 11 ✅ (2026-12-18): blur одразу робить запит адресою, фільтр додається до неї; e2e |

### 3. Ключі React і списки

| # | Баг | Де | Зміна |
|---|---|---|---|
| 3.1 | ✔M `key={id}` у змішаних списках (movie і tv id з різних просторів) і в recommendations між сторінками | trending/home/search `Content.tsx`, `Recommendations.tsx:25` | 2 ✅ дані (2026-12-11), 5 ✅ (2026-12-14): тренди — `MultiCard` з ключем `card.key`, RTL на однакових id; 6 ✅ (2026-12-15): ряди головної — `CardRow` з ключем `card.key`, RTL «фільм і серіал з однаковим id»; 7 ✅ (2026-12-16): рекомендації між сторінками — без дублів за `key`; 11 ✅ (2026-12-18): пошук — `MultiCard` і `card.key` |
| 3.2 | ✔L Дублі в combined credits (людина з кількома посадами) | `persons/[id]/components/Timeline.tsx`, crew-каруселі | 2 ✅ дані (2026-12-11), 7 ✅ (2026-12-16): Crew на деталях — людина з кількома посадами одним рядком (посади через кому); 10 ✅ (2026-12-18): фільмографія — тайтл один раз у своєму відділі, ролі через « / », посади через кому |

### 4. Query і помилки

| # | Баг | Де | Зміна |
|---|---|---|---|
| 4.1 | ✔M Помилка «Load more» ховає всю вже завантажену секцію | `Recommendations.tsx:52`, `Reviews/Reviews.tsx:50` | 7 ✅ (2026-12-16): `LoadMore` — `isFetchNextPageError` лишає показане, повтор `fetchNextPage()`; RTL і e2e |
| 4.2 | ?M «Try again» не перезапитує серверні дані (лише `reset()`) | `app/[locale]/error.tsx:30-33` | 4 ✅ (2026-12-14): «Try again» — `router.invalidate()` + скидання межі Query, перезапит перевірено e2e |
| 4.3 | ✔L Клієнтський 404 показує сторінку помилки замість not-found | `movies/[id]/components/Content.tsx:37-38` та ін. | 4 ✅ (2026-12-14): `notFound()` з server fn доходить до `defaultNotFoundComponent` і при клієнтському переході (e2e `/e2e-missing`) |

### 5. Відображення даних

| # | Баг | Де | Зміна |
|---|---|---|---|
| 5.1 | ✔M Невідоме значення показується як нуль: runtime «0 min», епізод «0min» (без пробілу), budget/revenue «$0.00», рецензія без оцінки «0%» | `MovieDetails.tsx:122,153,160`, `EpisodeCard.tsx:84`, `ReviewCard.tsx:43` | 2 ✅ дані (2026-12-11), 7 ✅ (2026-12-16): на деталях `null` не рендериться (runtime, бюджет, оцінка відгуку); 9 — епізод; 9 ✅ (2026-12-17): картка й модалка епізоду — невідомі тривалість, рейтинг, дата, голоси не дають бейджа (RTL) |
| 5.2 | ✔L Порожні рамки відгуків (контент `null`, а `<li>` рендериться) | `Reviews.tsx:60`, `ReviewCard.tsx:22` | 7 ✅ (2026-12-16): `visibleReviews` — лише відгуки з текстом; немає жодного — немає ні секції, ні пункту табу |
| 5.3 | ✔M Країни TV і мереж — ISO-коди замість назв | `helpers/transformData.ts:169-173,202-204` | 2 ✅ (2026-12-11) |
| 5.4 | ✔L Порожні рядки «Type:» і «Original language:» на TV | `TVShowDetails.tsx:175-178,198-201` | 7 ✅ (2026-12-16): факти — лише рядки зі значенням (`detailsFacts`) |
| 5.5 | ✔L Фільмографія: TV-ролі датуються датою старту шоу; весь crew підписаний «Producing» | `transformData.ts:372-376`, `Timeline.tsx:40` | 2 ✅ дані (2026-12-11), 10 ✅ (2026-12-18): рік TV-ролі — перша участь людини, crew — справжні відділи TMDB |
| 5.6 | ✔H Текст відгуку TMDB показується сирим: HTML (`<em>Fight Club</em>`) і markdown (`**…**`, `_…_`) видно як є. Безпечно (React екранує), але виглядає зламано; у Fight Club — відгуки r96sk, Wuchak. Варіанти: на сервері в схемі `review` звести до тексту (прибрати теги й markdown-розмітку) або рендерити безпечну підмножину markdown без HTML | `ReviewCard.tsx:103` (старий); новий — `src/components/details/ReviewCard.tsx`, схема `src/tmdb/schemas/reviews.ts` | `review-text-markup` ✅ (2026-12-22): `parseReviewText` у схемі `review` — фрагменти з жирним і курсивом, решта розмітки зведена до тексту |

### 6. i18n

| # | Баг | Де | Зміна |
|---|---|---|---|
| 6.1 | ✔M uk-сторінки без Overview/Biography: TMDB віддає `""` без uk-перекладу, fallback на en немає | `MovieDetails`, `TVShowDetails`, `CurrentSeason`, `PersonDetails`, `EpisodeCard` | 2 ✅ (2026-12-11), 7 ✅ (2026-12-16): деталі без опису — лише факти, без порожньої Overview; 9 ✅ (2026-12-17): опис сезону й епізоду без uk-перекладу — англійською (`withEnglishFallback`) |
| 6.2 | ✔M Мови, країни, посади crew англійською в uk; movie і TV показують spoken languages по-різному | `transformData.ts:91-93,165-167`, `MovieDetails.tsx:208`, `TVShowDetails.tsx:213` | 2 ✅ дані: `Intl.DisplayNames` (2026-12-11), 3 ✅ відділи crew, типи шоу, епізодів і відео — `src/lib/tmdbLabels.ts` (2026-12-14); посади crew (`job`) свідомо англійською — `i18n-routing` design.md, Non-Goals; 7 ✅ (2026-12-16): movie і TV — ті самі рядки мов у фактах |
| 6.3 | ✔L Глобальні 404 і error — тільки англійською, `lang="en"` | `app/global-not-found.tsx`, `app/global-error.tsx` | 3 ✅ `lang` документа, зокрема 404 і помилки (2026-12-14), 4 ✅ тексти 404 і помилки через `m.*` (2026-12-14) |
| 6.4 | ?L `airing_today`/`now_playing`/`upcoming` без `timezone`/`region` (дефолт America/New_York) | `services/tmdb/*` | 2 ✅ (2026-12-11): TV-списки з `timezone=Europe/Kyiv`; `region` не задаємо — з `region=UA` `now_playing` дає 47 фільмів, `upcoming` — 10, тож лишаємо світовий список, як у старому |

### 7. Проксі

| # | Баг | Де | Зміна |
|---|---|---|---|
| 7.1 | ✔M Rate limit в пам'яті інстансу; при 10k IP скидається всім | `app/api/tmdb/[...path]/route.ts:33,42-44` | зникає з проксі |
| 7.2 | ✔M Серверний fetch без таймауту (у проксі 8 с) | `services/tmdb/api.ts:59` | 2 ✅ (2026-12-11) |
| 7.3 | ✔L `page` до 999 при капі 500; серверні виклики минають валідацію (`include_adult=foo`) | `route.ts:12`, `search/[[...page]]/page.tsx:53` | 2 ✅ (2026-12-11) |

### 8. Картинки

| # | Баг | Де | Зміна |
|---|---|---|---|
| 8.1 | ?L Один список ширин для всіх типів картинок (у постерів немає w300/w1280, у бекдропів — w154/185/342/500); > 1280 → `original` | `services/tmdb/imageLoader.ts:10` | 4 ✅ (2026-12-14): ширини на тип (`src/lib/tmdbImage.ts`), без `original` |

### 9. Доступність

| # | Баг | Де | Зміна |
|---|---|---|---|
| 9.1 | ✔M Перемикач мови: `aria-label` перекриває видимий текст, показує поточну мову, а не цільову | `Header/components/SwitchLocale.tsx:24-34` | 3 ✅ (2026-12-14): посилання з видимою цільовою мовою, ім'я «UK — Українська», `hreflang`/`lang`; канвас оновлено; компонент — 👤 `LocaleSwitcher.tsx` |
| 9.2 | ✔L–M Поле пошуку в хедері без видимого фокусу (`outline: none`) | `styles/parts/header/navigation.css:41` | 4 ✅ (2026-12-14): у хедері іконка пошуку з видимим фокусом замість поля; 11 ✅ (2026-12-18): фокус поля на сторінці пошуку й у попапі — глобальна обводка `:focus-visible` |
| 9.3 | ✔L Голі числа popularity, `alt` бекдропа дублює назву, підписи соцмереж — сирі ключі | `PersonCard`, `CastCard`, `MovieDetails.tsx:42`, `SocialLinks.tsx:18` | 4 ✅ (2026-12-14): картки без popularity, `alt=""` у постерів (назва вже в тексті посилання); 7 ✅ (2026-12-16): бекдроп hero `alt=""`, соцмережі деталей — іконки з `aria-label` назвою мережі (`SOCIAL_LABELS`); 19 — решта |

### 10. Мертвий код

Не переноситься: `components/ui/data-display/ReadMore.tsx` (до того ж дає hydration mismatch), `mock/`, `styles/components/read-more.css`, `utils/logRequest.ts`.

## Реєстр оптимізацій (не баги)

| # | Що в старому | Ціна | Рішення | Зміна |
|---|---|---|---|---|
| O1 | Сирий TMDB дегідратується в HTML, `select: transform*` повторюється на клієнті | **висока**: credits 100–300 KB, combined_credits, епізоди з crew/guest_stars | трансформація на сервері, у кеш — тільки view model; обрізання полів | 2 ✅ (2026-12-11); 9 ✅ (2026-12-17): сезон без crew і гостей, епізод — лише view model; HTML сезону 6.9 КБ gzip, з модалкою 16.4 КБ |
| O2 | `similar` в `append_to_response` лише заради `total_results > 0` | 10–15 KB на сторінку | `hasSimilar: boolean` | 2 ✅ (2026-12-11) |
| O3 | 3 запити на детальну сторінку | | `recommendations` в `append_to_response` як page 1 | 2 ✅ (2026-12-11) |
| O4 | Сезон тягне повні деталі шоу заради назви й року | +1 запит | `tv/{id}?append_to_response=season/{n}` | 2 ✅ (2026-12-11); 9 ✅ (2026-12-17): сторінка сезону — один запит (+ бекдроп шоу) |
| O5 | Similar робить окремий запит «current» | +1 запит | читати з кешу деталей | 8 ✅ (2026-12-17): `similarQueries` бере ключ деталей рівно як `detailsQueries`; перехід деталі ↔ схожі без повторного запиту деталей (e2e) |
| O6 | Home і `/trending/day` p1 — різні ключі; reviews з locale в ключі | дубль кешу | одна фабрика на ендпоінт | 2 ✅ (2026-12-11), 6 ✅ (2026-12-15): ряди головної й `/trending` (`all/day`, `all/week`, p1) — той самий запис кешу, e2e «Show all без запиту `/_serverFn`»; 7 ✅ (2026-12-16): «All trending … today» на деталях — той самий запис, що `/trending?type=…`; відгуки без мови в ключі |
| O7 | ~15 ручних пар key+fn між `page.tsx` і `Content.tsx`; `PrefetchSuspense`, `withNotFound`, boilerplate | **висока** для підтримки | `queryOptions` + loader + `useSuspenseQuery` | 2, 5 ✅ (2026-12-14): сторінки списків — `loaderDeps` → `ensureQueryData` → `useSuspenseQuery` з тими самими опціями; 6 ✅ (2026-12-15): головна — чотири `ensureQueryData` паралельно, без `useQueries` + `combine`; 7 ✅ (2026-12-16): деталі — `detailsQueries` (деталі, тренди, відгуки) паралельно в `loader` |
| O8 | Проксі + allow-list шляхів + allow-list параметрів — три джерела правди | **висока** | `createServerFn` | 2 ✅ (2026-12-11) |
| O9 | Movie/TV-близнюки (~2500 рядків), trending day/week копії, 4 Filter, 5 копій switch по `media_type` | **висока** | медіа-модуль, `/trending?time` (замість `/trending/$time`, page-lists D1), `SearchParamTabs`, `MultiCard` | 4 ✅ `MultiCard` (2026-12-14), 5 ✅ (2026-12-14): один `/trending`, один `SearchParamTabs`, одна `MediaListPage` для Movie і TV; 7 ✅ (2026-12-16): один `MediaDetailsPage` на `/movies/$id` і `/tv-shows/$id`; 8 ✅ (2026-12-17): один `SimilarPage` на обидві сторінки схожих; 11 ✅ (2026-12-18): пошук — ті самі `SearchParamTabs` і `MultiCard`; рядок попапа і фільмографії — один `RowFrame` |
| O10 | YouTube-iframe на кожне відео | **висока** | фасад | 7 ✅ (2026-12-16): `VideoPreview` — обкладинка, iframe `youtube-nocookie` лише в `Modal` після кліку; без JS — посилання на YouTube |
| O11 | Backdrop `original` (1–3 MB) з preload під затемненням 85 %; фото Person двічі; ~7 preload-іконок | **висока** для LCP | ≤ `w1280`, `fetchpriority="low"`, preload лише LCP-постера, inline SVG | 4 ✅ (2026-12-14): ≤ `w1280`, `fetchpriority` у `TmdbImage`, `tmdbPreloadLink` для LCP-постера — підключать детальні сторінки; 7 ✅ (2026-12-16): деталі — preload постера hero з `HERO_POSTER_SIZES`, бекдроп ≤ w1280; 10 ✅ (2026-12-18): фото людини в hero й на фоні — з ширин `profile` (до h632), preload одного файлу |
| O12 | Swiper (~113 KB разом із react-truncate), Radix (~65 KB), `@mantine/hooks` (scroll-to-top ре-рендерить на кожен скрол) | середня | нативне | 4 ✅ (2026-12-14): shell без Swiper, Radix і `@mantine/hooks`; «нагору» — `IntersectionObserver`; 6 ✅ (2026-12-15): ряди-каруселі — `CardRow` на scroll-snap + `scrollBy` + `IntersectionObserver` замість Swiper; 7 ✅ (2026-12-16): деталі — `ExpandableText` (`line-clamp`) замість react-truncate, `Modal` на `<dialog>`, попап на `popover` + `@floating-ui/dom` замість Radix; 9 ✅ (2026-12-17): модалка епізоду — `<dialog>` з SSR, ARIA-таби без бібліотек, відео на місці прев'ю; 10а ✅ (2026-12-18): перегляд фото — той самий `<dialog>`, свайп кільця — pointer-події (`useRingDrag`); 11 ✅ (2026-12-18): попап — `Modal` на `<dialog>`, debounce — власний `useDebouncedValue` замість `@mantine/hooks` |
| O13 | Плейсхолдер data-URI в `style` кожної картки, імпорт із `next/dist/...` | низька | CSS-фон обгортки | 4 ✅ (2026-12-14): плейсхолдер — фон обгортки постера |
| O14 | Власний `NavigationProgress` з подіями | середня | `useRouterState` | 4 ✅ (2026-12-14): `ProgressBar` на `useRouterState` |
| O15 | `staleTime: Infinity` vs revalidate vs `Cache-Control` max-age 60; `gcTime` 5 хв | середня | одна таблиця | 2 ✅ (2026-12-11) |
| O16 | Timeline рендерить 500+ карток | середня | ліміт + `content-visibility: auto` | 10 ✅ (2026-12-18): 12 рядків відділу, решта — «Show more» з `credit-lazy`; без JS — у `<noscript>`; 10а ✅ (2026-12-18): Crew деталей — у DOM 4 відділи по 3 людини, решта — «Show more» з `crew-lazy` |
| O17 | `shemas.ts` бреше про nullable; `as`/`any`; ручний `types.ts` | середня | zod + `z.output` | 2 ✅ (2026-12-11) |
| O18 | Брейкпоінти в трьох місцях; CSS movie/TV продубльовано; PostCSS-тулчейн з insiders-пакетом | середня | `@theme` + TS-константи; `@tailwindcss/vite` | 1, 4 ✅ (2026-12-14): `@theme` + `src/lib/breakpoints.ts`, спільні картки для movie і TV |
| O19 | ESLint 8 legacy; немає тестів; немає валідації env | низька | ESLint 9 flat, `yarn check`, zod-env | 1 |

## Правки дизайну, врахувані в плані

- **9.12** (версія `1796818515-05fd`):
  - hover фото людини — рамка акценту;
  - hover мобільних чипів і Adult;
  - «See all results» — ghost-кнопка на всю ширину;
  - «See all» біля заголовків — акцент + підкреслення;
  - 404/Error — декор у контейнері 1280;
  - Crew на mobile — повний список без «All crew» (тому crew на сервері не обрізається, лише зливається по людині).
- **18.12** (3D; дошка R3F і журнал канваса оновлені): на three.js — кільце Home, карта кар'єри, 404; плівку сезону прибрано, постер Movie/TV — на CSS, reel loader скасовано.

## Відкладено / не переносимо

- Popularity.
- Підказки клавіш у попапі пошуку.
- Autoplay каст-каруселі.
- Світла тема.
- Індексація лишається закритою.
