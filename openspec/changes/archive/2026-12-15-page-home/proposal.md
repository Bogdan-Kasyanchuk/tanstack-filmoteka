## Why

Головна досі заглушка з bootstrap: h1 «Filmoteka» і сітка популярних фільмів, яка лише перевіряє шар даних. За редизайном головна — вітрина сайту: hero з кільцем популярних фільмів і три ряди трендів. Hero ще й готує місце для першої 3D-сцени (зміна 13, R3F-кільце): стан «поточний постер» і статичний fallback мають з'явитися раніше за WebGL, щоб сцена потім лише підключилася до готового стану.

## What Changes

**Hero «Popular movies»** — популярні фільми першої сторінки (операція «Hero головної» вже є в шарі даних):
- поточний фільм: бейдж «#N Popular movie», 18+ (якщо є), ★ рейтинг · рік · жанри, назва (h1), опис, кнопки «More details» (сторінка фільму) і «All popular» (`/movies?type=popular`);
- праворуч (desktop) або над текстом (mobile) — **CSS-3D-кільце з 10 постерів** як на дошках: поточний спереду, підсвічений лампою, решта притемнені; при зміні поточного кільце повертається. Декоративне: приховане від допоміжних технологій, без кліків. Промінь, пил і пляма світла — CSS-шари. У зміні 13 це кільце стане fallback'ом R3F-сцени;
- керування: «Попередній», лічильник «1 / 20», «Наступний», «Пауза автопрокрутки». Автопрокрутка — 5 с на фільм, по колу. Ручний крок перезапускає відлік. Без автопрокрутки, коли користувач просить менше руху (`prefers-reduced-motion`) — тоді й кнопки паузи немає. Автопрокрутка також стоїть, поки hero поза екраном, вкладка прихована або фокус з клавіатури всередині hero;
- зміна поточного фільму оголошується допоміжним технологіям лише після дії користувача, а не на кожному кроці автопрокрутки;
- без JavaScript видно перший фільм з усіма посиланнями.

**Три ряди трендів** — горизонтальні каруселі:
- **Trending today** — фільми й серіали за день (`trending/all/day`, люди відфільтровані), «Show all trending today» → `/trending`;
- **Trending people** — люди за день (`trending/person/day`), «Show all trending people» → `/trending?type=person`;
- **Trending this week** — фільми й серіали за тиждень (`trending/all/week`), «Show all trending this week» → `/trending?time=week`.

Desktop: 5 медіа-карток або 6 людей у видимій частині, стрілки «Попередні» / «Наступні», неактивні на краях. Mobile: картки 128 px, прокрутка пальцем, без стрілок; ряд виходить за падінги контенту до краю екрана.

**Новий ui-kit-компонент «Card row»** — ряд-карусель на CSS scroll-snap + стрілки (`scrollBy`), стан стрілок через `IntersectionObserver` (рішення master plan про каруселі). Той самий ряд піде на детальні сторінки (Trending today, Cast — зміни 7, 10).

**Плитка людини в ряду — 2:3, радіус 12** замість 3:4 / 16. На всіх дошках пізніше правило перекриває базове `.pc .ph`, тож фактичний дизайн — 2:3. **BREAKING** для `PersonTile` (поки що він ніде не вжитий, крім тестів).

**Документ:** заголовок — назва сайту (як «сторінка без власної назви»), опис — «Trending movies, series, tv shows, actors and members of film crews.».

**Назва сайту в документі перекладається** (рішення користувача 2026-12-15): на uk-сторінках `<title>`, `og:title` і `og:site_name` — «Фільмотека» (`Фільми: Популярні | Фільмотека`), на en — «Filmoteka». Стосується всіх сторінок, не лише головної. Лого в хедері й футері, а також `manifest.webmanifest` лишаються «Filmoteka».

**Кеш:** ряди «Trending today» і «Trending this week» беруть ті самі `queryOptions`, що й `/trending` і `/trending?time=week`: перехід з головної на «Show all» не робить нового запиту. Фільтрація людей — у компоненті, не на сервері, саме щоб не розщеплювати запис кешу.

**Повідомлення:** «#{rank} Popular movie», «More details», «All popular», «Trending people», «Show all trending people», «Popular movies carousel», «Previous movie», «Next movie», «Pause autoplay» (перемикач з `aria-pressed`, підпис незмінний) — в обидва `messages/*.json`.

**Режим роботи:**
- 👤 **стан поточного постера hero** — хук: поточний індекс, «наступний» / «попередній» по колу, автопрокрутка 5 с з паузою й перезапуском відліку після ручного кроку, вимкнення автопрокрутки ззовні (reduced motion, поза екраном). До нього 🤖 кладе червоні тести.
- 🤖 усе інше: розмітка hero і кільця, `CardRow`, ряди, `PersonTile`, роут, повідомлення, тести й e2e.

## Реєстр master plan

**Баги:**
- **3.1 (частина 6)** — у рядах трендів ключ картки `${media}-${id}` (через `MultiCard`/`card.key`): фільм і серіал з однаковим id не злипаються. У старій головній був `key={item.id}`.

**Оптимізації:**
- **O6 (частина 6)** — головна і `/trending` (`all/day` і `all/week`, p1) ділять записи кешу; перевіряється e2e «Show all без нового запиту».
- **O7 (частина 6)** — `loader(ensureQueryData)` для чотирьох запитів паралельно → `useSuspenseQuery` з тими самими опціями; без `useQueries` + ручного `combine` старої головної.
- **O12 (частина 6)** — ряди-каруселі без Swiper: CSS scroll-snap + `scrollBy` + `IntersectionObserver`.

## Дошки канвасу

Звірка — канвас «Filmoteka Redesign» `1797240528-36ba`:
- `Main` (desktop 1440), `Mobile` (390);
- `R3F` — поведінка кільця (5 с на постер, reduced motion → без автопрокрутки, пауза поза екраном), `Projector` — промінь, лампа, притемнення непоточних постерів;
- журнал (`canvas.json`, нотатки `handoff`, `handoff2`): «Home hero» (відступи), «Рев'ю 8.12 — Home: три ряди замість сіток», «Винятки — Mob Home hero: кнопки 310, текст 370».

## Capabilities

### New Capabilities
- `home-page`: головна сторінка. Hero популярних фільмів (вміст поточного фільму, кільце-fallback, керування, автопрокрутка й пауза, reduced motion, оголошення змін), три ряди трендів з «Show all», заголовок і опис документа, спільний кеш з `/trending`, робота без JavaScript.

### Modified Capabilities
- `document-shell`: вимога «Title template» — назва сайту в заголовку мовою сторінки: `Filmoteka` англійською, `Фільмотека` українською.
- `ui-kit`: нова вимога «Card row» (ряд-карусель: видима кількість карток desktop/mobile, стрілки й їхній стан на краях, прокрутка без JS, доступне ім'я); зміна вимоги «Person cards» — фото в ряду 2:3 замість 3:4.

## Impact

- **Роут:** `src/routes/index.tsx` — заглушка стає головною (`loader` з чотирма `ensureQueryData`, `head` з описом).
- **Компоненти:** новий `src/components/home/` (hero, кільце, ряди), `src/components/ui/CardRow.tsx`, хук стану hero (👤) і хелпер reduced motion / видимості; `src/components/cards/PersonTile.tsx` — 2:3, r12; `src/lib/imageSizes.ts` — `sizes` для рядів і постерів кільця.
- **Назва сайту:** `src/lib/seo.ts` — назва з повідомлення `page_site_name` у момент виклику (`title`, `og:title`, `og:site_name`); `page_home_title` видаляється (h1 головної стає назвою фільму). Тести з uk-заголовками: `src/lib/seo.test.ts`, `src/routes/movies/index.test.ts`, `tests/e2e/lists.spec.ts`, `tests/e2e/document.spec.ts`.
- **Анімації:** `sway` для кільця в `@theme` (`app.css`), під загальним правилом reduced motion.
- **Дані:** без нових операцій і фікстур (`movie/popular`, `genre/movie/list`, `trending/all/day|week`, `trending/person/day` — уже є обома мовами).
- **Повідомлення:** `messages/en.json`, `messages/uk.json`.
- **Тести:** Vitest — хук hero (👤 червоні тести), `CardRow`, hero (RTL), `PersonTile`; Playwright — новий `tests/e2e/home.spec.ts` (en/uk, desktop/mobile, без JS, reduced motion, «Show all» без запиту). Наявні e2e, що чекають `getByTestId('popular-movies')` на `/` (`data`, `i18n`, `shell`, `states`), переходять на нові опори головної.
- **Залежності:** нових немає.
- **Документація:** `CLAUDE.md` (розділ «Головна»), `migration-master-plan.md` (✅ 3.1, O6, O7, O12 для зміни 6).
