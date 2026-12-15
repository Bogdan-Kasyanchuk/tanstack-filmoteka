## 1. Фундамент: канвас, повідомлення, тема, іконки

- [x] 1.1 🤖 Перед стартом перечитати дошки `Main`, `Mobile`, `R3F`, `Projector` і журнал: канвас міг змінитися після `1797240528-36ba`. Якщо версія нова — записати її в design.md (Context) і звірити розбіжності. Перевірка — у design.md актуальна версія канвасу; розбіжності або виправлені в артефактах, або їх немає.
- [x] 1.2 🤖 Повідомлення в обидва `messages/*.json` (spec home-page, D5, D7):
  - `label_popular_rank` з `{rank}` — «#{rank} Popular movie» / «#{rank} серед популярних»;
  - `action_more_details` — More details / Детальніше;
  - `action_all_popular` — All popular / Усі популярні;
  - `section_trending_people` — Trending people / Люди в тренді;
  - `action_show_all_trending_people` — Show all trending people / Показати всіх людей у тренді;
  - `a11y_popular_movies_carousel`, `a11y_previous_movie`, `a11y_next_movie`, `a11y_pause_autoplay`;
  - наявні невживані `a11y_previous` / `a11y_next` беруть стрілки рядів. uk-формулювання перевірити під ряд карток («Попередні» / «Наступні»).

  Перевірка — `yarn vitest run src/lib/messages.test.ts` зелений; `yarn i18n:compile` без помилок.
- [x] 1.3 🤖 Назва сайту мовою сторінки (spec document-shell «Title template», D11):
  - повідомлення `page_site_name` (Filmoteka / Фільмотека) в обидва `messages/*.json`;
  - `src/lib/seo.ts` — назва в `title`, `og:title`, `og:site_name` з `page_site_name` у момент виклику;
  - спершу червоний тест у `src/lib/seo.test.ts`: `seo({ title: 'Фільми', locale: 'uk' })` → «Фільми | Фільмотека», `og:site_name` «Фільмотека»; без `title` → «Фільмотека»; en без змін;
  - оновити uk-очікування в `src/routes/movies/index.test.ts` і `tests/e2e/lists.spec.ts` (`… | Фільмотека`); у `tests/e2e/document.spec.ts` — сценарій «Ukrainian site name» (`/uk/movies?type=popular`: `<title>`, `og:title`, `og:site_name`, лого в банері — «Filmoteka»);
  - `page_home_title` видалити разом із заглушкою головної в 7.3 (до того її ще вживає h1).

  Перевірка — `yarn vitest run src/lib/seo.test.ts src/routes/movies src/lib/messages.test.ts` зелений; `yarn test:e2e document lists` зелений.
- [x] 1.4 🤖 `src/styles/app.css` (D3, D7, D9):
  - `--animate-sway` + `@keyframes sway` (`rotateX(-8deg) rotateY(5deg)` → `rotateY(-5deg)`, 6 s, alternate);
  - `@utility card-row-5` / `card-row-6` (ширина картки ряду через `calc` з gap 24 / 16);
  - `@utility beam`, `motes`, `pool` — шари світла hero з дошки `Main` (`clip-path` через CSS-змінну `--clip`).

  Перевірка — `yarn build` без помилок CSS; утиліти видно в згенерованому CSS (`grep card-row-5 dist/client/assets/*.css`).
- [x] 1.5 🤖 Іконка `Pause` у `src/components/icons/` (inline SVG, `aria-hidden`, `currentColor`, як `Play`), експорт з `index.ts`, рядок в `icons.test.tsx`. Перевірка — `yarn vitest run src/components/icons` зелений.

## 2. Браузерні хуки

- [x] 2.1 🤖 `src/lib/hooks/useReducedMotion.ts`, `useDocumentVisible.ts` — `useSyncExternalStore`, серверний знімок `false` / `true`; `useInView.ts` — `IntersectionObserver`, `threshold: 0`, cleanup `disconnect` (D4). Тести (jsdom, з моками `matchMedia`, `document.visibilityState`, стабом `IntersectionObserver`): початкове значення, оновлення за подією, відписка при демонтажі. Перевірка — `yarn vitest run src/lib/hooks` зелений; `scan_arrows` без зауважень.

## 3. Ряд карток і плитка людини

- [x] 3.1 🤖 Червоні RTL-тести `src/components/ui/CardRow.test.tsx` (spec ui-kit «Card row», D7), стаб `IntersectionObserver` з ручним викликом колбеку:
  - `<section>` з ім'ям заголовка, `<ul>` з `li` на кожен запис;
  - на старті «Previous» `disabled`, «Next» — ні; подія «останній видимий» → «Next» `disabled`;
  - клік «Next» кличе `scrollBy` з `left` = одна картка з проміжком; під reduced motion — `behavior: 'auto'`;
  - у серверному рендері (`renderToString` під роутером) стрілок немає (D6).

  Перевірка — тест червоний через відсутній модуль.
- [x] 3.2 🤖 `src/components/ui/CardRow.tsx` за D7 і дошками. Шапка — h2 48 / 32 + круглі стрілки `iconButtonClasses('round')`, `md:flex`. Ряд — `snap-x snap-mandatory`, `scrollbar-none`, mobile `-mx-5 px-5 scroll-px-5` і `basis-32`, desktop `card-row-5` / `card-row-6`. Класи — за скілом `tailwind-format`. Перевірка — тести 3.1 зелені; `scan_classnames` і `scan_values` без зауважень.
- [x] 3.3 🤖 `PersonTile` → фото 2:3, `rounded-12`, тінь постера (spec ui-kit «Person cards», MODIFIED). Тест `cards.test.tsx` — клас пропорції і сценарій «Person card in a row»; `PERSON_TILE_SIZES` під ряд головної (desktop ≈ 200, mobile 128). Перевірка — `yarn vitest run src/components/cards` зелений.

## 4. CSS-кільце

- [x] 4.1 🤖 Червоний тест `src/components/home/ringSlots.test.ts` (D3):
  - `ringSlots(0, 20)` — слот 0 → фільм 0, слот 1 → 1, …, слот 5 → 5, слот 6 → 16, слот 9 → 19;
  - `ringSlots(-1, 20)` — слот 9 → 19 спереду;
  - `ringSlots(23, 20)` — слот 3 → фільм 3;
  - `ringSlots(0, 6)` — 6 слотів, кожен фільм один раз.

  Перевірка — тест червоний через відсутній модуль.
- [x] 4.2 🤖 `src/components/home/ringSlots.ts`. Перевірка — тести 4.1 зелені.
- [x] 4.3 🤖 `src/components/home/PosterRing.tsx` (D3): пропси `items`, `position`. Зовнішній блок `aria-hidden` + `pointer-events-none`; `animate-sway`; кільце `rotateY(-36deg·position)` з `transition`; передній постер — рамка й світіння лампи, `priority` лише в позиції 0 при SSR; решта — `brightness-45 saturate-70`, `lazy`. Розміри desktop / mobile — CSS-змінні з `md:`. RTL-тест: кільце приховане від дерева доступності; передній слот — фільм `position`. Перевірка — тест зелений; `scan_values` без зауважень.

## 5. Стан hero (навчальний блок)

- [x] 5.1 🤖 Червоні тести `src/components/home/useHeroCarousel.test.tsx` (`.tsx` — `renderHook` потребує jsdom, а `*.test.ts` іде в node) для 👤 5.2 (spec home-page «Hero carousel controls», «Hero autoplay»; API — design.md D1), `renderHook` + `vi.useFakeTimers()`:
  - старт: `position 0`, `index 0`, `paused false`, `lastChange 'initial'`;
  - `next()` ×20 → `index 0`, `position 20`; `previous()` з 0 → `index 19`, `position -1`;
  - 5000 мс → `index 1`, `lastChange 'auto'`; ще 5000 → `index 2`;
  - 4000 мс → `next()` → ще 4000 → `index 1` (відлік перезапущено), ще 1000 → `index 2`;
  - `togglePause()` → 10 000 мс → індекс не змінився; ще раз `togglePause()` → через 5000 крок;
  - `canAutoplay: false` → 10 000 мс без кроків; `rerender` з `true` → через 5000 крок;
  - ручний крок → `lastChange 'user'`;
  - демонтаж — жодного таймера (`vi.getTimerCount() === 0`);
  - стрілки працюють на паузі; `total: 1` — без автокроків; `total: 0` — `index` 0, а не `NaN`.

  Перевірка — `yarn vitest run src/components/home/useHeroCarousel.test.tsx` червоний через відсутній модуль, а не через синтаксис тесту.
- [x] 5.2 👤 Написати хук `src/components/home/useHeroCarousel.ts` — стан поточного постера hero: позиція, «наступний» / «попередній» по колу, автопрокрутка 5 с з паузою користувача і зовнішньою забороною `canAutoplay`.

  Підказки:
  1. **Напрям.** Стан — одне ціле `position`, яке ніколи не «загортається»: кільце крутиться на кут від нього, а поточний фільм — його залишок від ділення на `total` (D1, чому так — D3). Автопрокрутка — не інтервал, а **один** відкладений крок, що заводиться заново щоразу, коли змінилася позиція або дозвіл на автопрокрутку. Тоді ручний крок сам перезапускає відлік. Пауза користувача і `canAutoplay` ззовні — дві різні речі: перша — стан хука, друга — вхід.
  2. **API.**
     - `useState` (або `useReducer`, якщо зручніше тримати `position` і `lastChange` разом) — React → «useState», «Extracting State Logic into a Reducer».
     - `useEffect` з cleanup `clearTimeout` — React → «Synchronizing with Effects» → «How to handle the Effect firing twice in development». Залежності ефекту — саме те, що має перезапускати відлік.
     - Залишок для від'ємних чисел: `-1 % 20 === -1` у JS, тож потрібна формула `((n % m) + m) % m`.
     - Тести — Vitest → «Mocking → Timers» (`vi.advanceTimersByTime`), `renderHook` / `act` з `@testing-library/react`.
  3. **Майже код.**

     ```ts
     const AUTOPLAY_MS = 5000;

     type Change = 'initial' | 'user' | 'auto';

     export function useHeroCarousel(options: { total: number, canAutoplay: boolean }) {
         const [ state, setState ] = useState({ position: 0, lastChange: 'initial' as Change });
         const [ paused, setPaused ] = useState(false);

         const step = (delta: number, change: Change) => {
             setState(prev => ({ position: prev.position + delta, lastChange: change }));
         };

         const autoplay = options.canAutoplay && !paused && options.total > 1;

         useEffect(() => {
             if (!autoplay) {
                 return;
             }

             const timer = setTimeout(() => {
                 step(1, 'auto');
             }, AUTOPLAY_MS);

             return () => {
                 clearTimeout(timer);
             };
         }, [ autoplay, state.position ]);

         return {
             position: state.position,
             index: mod(state.position, options.total),
             lastChange: state.lastChange,
             paused,
             next: () => { step(1, 'user'); },
             // previous, togglePause — так само
         };
     }
     ```

     Подумай: чому в залежностях `state.position`, а не `index`? Що станеться з відліком, якщо `canAutoplay` блимне `false → true`?

  Перевірка — тести 5.1 (`useHeroCarousel.test.tsx`) зелені; `scan_arrows` без зауважень; `yarn check` зелений.
- [x] 5.3 🤖 Рев'ю 👤 5.2:
  - сценарії spec «Hero autoplay»;
  - cleanup таймера в усіх гілках;
  - від'ємна позиція;
  - `total` 0 / 1 не ламає хук;
  - конвенції (стрілки-void з блоковим тілом, імпорти).

  Зауваження — списком у чаті, правки робить користувач. Перевірка — користувач підтвердив, що зауважень не лишилося.

## 6. Hero

- [x] 6.1 🤖 `src/components/home/HeroInfo.tsx` (spec «Hero shows the current popular movie», D5): бейджі (`label_popular_rank`, 18+), мета (★ рейтинг · рік · до 3 жанрів через `formatScore` / `formatYear`, невідоме не рендериться), h1 Fira 56 капсом, від md — `hero-title` (72 → 100, до 3 рядків), опис з `md:fit-lines` і «…» через `useFitLines` (hero від md — рівно 486, design.md «Відхилення» 7; mobile-відступи — «Відхилення» 11), кнопки `ButtonLink` «More details» → `/movies/$id` і «All popular» → `/movies?type=popular`. Живу область `aria-live` задає батько. Перевірка — `yarn typecheck` зелений; `scan_classnames` без зауважень.
- [x] 6.2 🤖 `src/components/home/HeroControls.tsx`: `role="group"` з `a11y_popular_movies_carousel`, стрілки `a11y_previous_movie` / `a11y_next_movie`, лічильник `N / M` (tabular), кнопка паузи з `aria-pressed` і `motion-reduce:hidden` (D4). Рендериться лише після `useHydrated()` (D6). Перевірка — `yarn typecheck` зелений.
- [x] 6.3 🤖 Червоні RTL-тести `src/components/home/HomeHero.test.tsx` на фікстурі hero (через `loadHomeHero` з MSW або зібраний масив `HeroItem`), `renderAtUrl`:
  - h1 — перший фільм, «#1 Popular movie», «More details» → `/movies/<id>`, «All popular» → `/movies?type=popular`;
  - фільм без рейтингу, року, жанрів і опису — жодного «0», порожнього бейджа чи `<p>`;
  - «Next movie» → h1 другого фільму, «2 / 20»; «Previous movie» з першого → «20 / 20»;
  - `aria-live`: `off` на старті, `polite` після кліку;
  - кільце не в дереві доступності;
  - мок `matchMedia` з reduce → кнопки паузи немає.

  Перевірка — тест червоний через відсутній `HomeHero`.
- [x] 6.4 🤖 `src/components/home/HomeHero.tsx` (D4, D9): секція з `aria-label` «Popular movies», фон і шари `pool` / `beam` / `motes`, градієнти, `PosterRing`, `HeroInfo` в live-області, `HeroControls`. `canAutoplay` — з `useReducedMotion`, `useInView`, `useDocumentVisible` і фокусу (`focusin` / `focusout` + `:focus-visible`). Розкладка desktop / mobile — за дошками (Context design.md). Перевірка — тести 6.3 зелені; `scan_classnames`, `scan_cn_order`, `scan_values`, `scan_arrows` без зауважень.

## 7. Головна сторінка

- [x] 7.1 🤖 Червоні e2e `tests/e2e/home.spec.ts` (spec home-page, ui-kit «Card row»; D10):
  - `/` — hero, далі заголовки «Trending today», «Trending people», «Trending this week» у порядку; h1 — перший фільм `movie-popular.en.json`; `<title>` «Filmoteka», опис `page_home_description`;
  - `/uk` — `<title>` «Фільмотека» (D11);
  - `/uk` — h1 з `movie-popular.uk.json`; у фільму без uk-опису видно англійський; «Показати все, що у тренді цього тижня» → `/uk/trending?time=week`;
  - «Next movie» / «Previous movie» / лічильник, адреса не змінюється;
  - `page.clock`: 5 с → «2 / 20»; пауза → 10 с без змін; Tab до «More details» → 10 с без змін; прокрутка hero за екран → без змін;
  - `emulateMedia({ reducedMotion: 'reduce' })` — 10 с без змін, кнопки паузи немає, «Next movie» працює;
  - desktop 1440: у ряду «Trending today» видно 5 карток, «Previous» неактивна; «Next» → видно 6-ту; ряд людей — 6;
  - mobile 390: стрілок рядів немає, картка 128 px;
  - без JS: hero з першим фільмом, картки трьох рядів, «Show all…», керування hero немає;
  - «Show all trending today» → `/trending` без запиту `/_serverFn`;
  - CDN-заголовок `/` — 3600 (переноситься з `data.spec.ts`).

  Перевірка — `yarn test:e2e home` червоний на відсутній головній.
- [x] 7.2 🤖 `src/components/home/TrendingRows.tsx` (D8): три `CardRow`. Медіа-ряди — `results.filter(card => card.media !== 'person')` → `MediaCard`. Ряд людей — `PersonTile` з `departmentLabel`. Порожній ряд не рендериться. Під кожним — `ButtonLink variant="line"` «Show all…» (mobile — `block`) з адресою за таблицею spec. RTL-тест: тренди з людиною → людина лише в ряду людей; фільм і серіал з однаковим id — дві картки без попередження про ключі. Перевірка — тест зелений.
- [x] 7.3 🤖 Роут `src/routes/index.tsx` (D8): фабрика `homeQueries()` з `getLocale()` у момент виклику, `loader` — `Promise.all` з чотирьох `ensureQueryData`, компонент — чотири `useSuspenseQuery` → `HomeHero` + `TrendingRows`, `head` — `seo({ description: m.page_home_description() })`. Заглушковий коментар, `data-testid="popular-movies"` і повідомлення `page_home_title` (обидва `messages/*.json`) прибрати; нові опори — `data-testid="home-hero"` і `aria-labelledby` рядів. Перевірка — e2e 7.1 зелені в chromium, webkit, mobile.
- [x] 7.4 🤖 Наявні e2e, що чекали `popular-movies` на `/`:
  - `data.spec.ts` — h1 hero = перший фільм `movie-popular`, у ряду «Trending today» назви з `trending-all-day`, перевірки сирих полів і «браузер не ходить у TMDB» — на новій головній;
  - `i18n.spec.ts` (h1 «Filmoteka» на `/` → назва першого фільму), `shell.spec.ts`, `states.spec.ts` — очікування головної через `home-hero`.

  Перевірка — `yarn test:e2e` зелений повністю.

## 8. Звірка й завершення

- [x] 8.1 🤖 Візуальна звірка з дошками на 1440 і 390: `/` і `/uk` — скриншоти Playwright проти `Main` і `Mobile` (hero, кільце, три ряди, відступи 40 / 20 / 32). Розбіжності — або виправити, або дописати в design.md «Відхилення від дошок» з причиною. Окремо — WebKit mobile: кути постерів кільця не губляться під 3D (Risks). Перевірка — список розбіжностей порожній або кожна пояснена в design.md.
- [x] 8.2 🤖 Документація й ревізія:
  - скрипти `tailwind-format` (`scan_classnames`, `scan_cn_order`, `scan_values`, `scan_arrows`) по `src`;
  - CLAUDE.md — розділ «Головна»: стан hero (`useHeroCarousel`, `position`), `PosterRing` як майбутній fallback R3F, `CardRow`, браузерні хуки в `src/lib/hooks/`, спільний кеш трендів з `/trending`;
  - master plan — ✅ з датою для 3.1 (частина 6), O6, O7, O12 (частина 6); у зміні 12 позначити, що `useReducedMotion` уже є; у зміні 13 — що CSS-кільце і `useHeroCarousel` готові до синхронізації.

  Перевірка — скрипти без зауважень; `yarn check` зелений; `yarn test:e2e` зелений повністю.
- [x] 8.3 🤖 Деплой на preview / `develop` і `node scripts/check-deploy.ts <url>`. Вручну: `/uk` з hero українською й автопрокруткою; «Show all trending today» відкриває `/trending` без нового запиту (Network); з reduce motion у DevTools автопрокрутки немає; у справжньому Safari (macOS, iOS) кільце об'ємне, спереду — поточний постер, кути закруглені (Playwright WebKit `preserve-3d` не рендерить — design.md, Risks). Перевірка — скрипт зелений, спостереження збігаються. Зроблено 2026-12-15: `develop` (PR #6), `check-deploy` 7/7 — перевірку головної в скрипті оновлено під hero й ряди трендів; ручні перевірки, зокрема кільце в Safari, — користувач.
