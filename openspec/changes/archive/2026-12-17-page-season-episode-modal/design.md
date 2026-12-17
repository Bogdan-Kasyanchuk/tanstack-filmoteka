## Context

Мотивація — `proposal.md`. Вимоги — `specs/season-page/spec.md`, дельта `specs/tmdb-data/spec.md`.

**Стан після `page-similar`:**
- `src/routes/tv-shows/$id_.season.$season.tsx` — заглушка: `params` з `parseId` / `parseSeason` (сезон 0 дозволено, ведучі нулі — 404), `PageHeading` «Season: 1», у крихтах `#1396`. Роут невкладений (`$id_`): `MediaDetailsPage` не рендерить `<Outlet />`.
- Шар даних готовий (`src/tmdb/tv.ts`, `tv.server.ts`, `schemas/tv.ts`):
  - `seasonQueryOptions({ id, season, locale })`, ключ `['tmdb', 'season', input]`. Один запит `tv/{id}?append_to_response=season/{n}` (O4). Сезону немає → `notFound()`. Порожній uk-опис → en через `…/translations`. View model: `show: { id, title, year }`, `name`, `overview`, `posterPath`, `date`, `seasonNumber`, `score`, `episodes: EpisodeCard[]` (без опису, crew і гостей). **Бекдропа шоу немає**: на дошці він фон hero;
  - `episodeQueryOptions({ id, season, episode, locale })`, ключ `['tmdb', 'episode', input]`. Один запит з `credits,external_ids,images,videos,translations` і `include_image_language`. Невідомий епізод — 404 TMDB → `notFound()`. View model: картка + `overview` (з en-фолбеком), `crew: CrewDepartment[]` (`groupCrew`), `cast` з `guest`, `stills`, `videos`, `socialLinks` (IMDb, Wikidata);
  - обидва — клас `details` (`cacheFor`, `staleTime` доба).
- Фікстури: `tv-1396-season-1` (en, uk: 7 епізодів, сьомий — `finale`), `tv-1396-s1e1` (en, uk: 6 каст, 17 гостей, 7 crew, 12 кадрів, 14 відео), `tv-1396-season-1-translations`. Епізоду 2 немає.
- UI kit і деталі:
  - `Modal`: нативний `<dialog>`, `showModal()` з ефекту за пропом `open`, `onClose` на подію `close`, шапка з `controls` і «Close», ручка на mobile;
  - висоти не обмежено, вміст не прокручується окремо. Без JS модалки не видно;
  - `HeroPoster` (350 / 136, `animate-tilt`, `priority`), `hero-shade`, `Breadcrumbs`, `Badge` (`sm`/`md`), `ExpandableText` (`lines` 5, `mdLines` 9);
  - `PersonRow`, `VideoPreview` (без JS чи без `onOpen` — посилання на YouTube; з `onOpen` після гідратації звичайний клік кличе його), `VideoDialog` (iframe `youtube-nocookie` з `autoplay`), `SocialLinks`, `SectionTitle`, `IconButton`, `IconLink`, `TmdbImage` (`still` — w92 / w185 / w300);
  - `episodeTypeLabel` у `tmdbLabels.ts`, `formatDate` (`dateStyle: 'long'`), `formatRuntime` («59m» / «59 хв»), `formatScore`, `count_votes`.
- Роутер: `scrollRestoration: true`, `defaultPreload: 'intent'`. Будь-яка навігація за замовчуванням прокручує нагору (`resetScroll`).
- Без JS: `<noscript><style>` у `__root.tsx` (`NO_SCRIPT_CSS`) знімає обрізання з `[data-expandable]` і згортання з `[data-collapsible]`.

**Канвас «Filmoteka Redesign» `1797502560-026c`** (2026-12-17, звірено на старті apply; пропозиція писалася з `1797434274-96df`). Після apply — `1797513269-af31`: на канвас перенесено правки з рев'ю в браузері — крихти mobile гортаються з затемненням (усі mobile-дошки з крихтами), лінія активного таба модалки — над сірою, таби mobile-модалки гортаються; запис «СЕЗОН (17.12)» у журналі `handoff2`. Дошки `Season`, `MobileSeason`, `EpisodeModal`, `EpisodeModalCast`, `EpisodeModalMedia`, `MobileEpisodeModal`, `MobileEpisodeModalOverview`, `MobileEpisodeModalMedia`; журнал `handoff` і `handoff2`. Звірка нової версії: записи журналу про сезон, картку епізоду й модалку ті самі; розміри дошок (hero 350×525 / 136×204, h1 88, модалка 800, затухання 80, стани `.epcard`, `.still`, `.prow`, `.tab`) — ті, що нижче. Розбіжностей немає.

Що з дошок береться:
- **hero сезону = hero серіалу.** Бекдроп під `hero-shade`, крихти, постер 350×525 (mobile 136×204) з нахилом. Колонка (gap 20): бейджі → h1 (88 капсом, lh .92; mobile 36, lh .95) → опис 16 / lh 1.6 / `muted`, max 720. На mobile опис під hero, 14, 5 рядків + «Read more». Плівки (3D) немає;
- **бейджі hero:** «SEASON 1» — accent; ★ рейтинг, дата, «10 episodes» — нейтральні. Desktop h24/14, mobile h20/12;
- **Episodes:**
  - відступи: hero → 20 → h2 «Episodes» (48 / mobile 32) → 20 → сітка;
  - сітка: desktop 4 колонки, gap 24; mobile 2 колонки, gap 12/8;
- **картка епізоду:**
  - кадр 16:9 на всю картку, р12, рамка `white/6`;
  - затемнення знизу `bg/95 → bg/55 → bg/10`;
  - бейджі 20/12 на склі `bg/74` + blur. Зліва вгорі «E01» і ★; справа вгорі «54 min». Mobile — 16/10, відступ 4;
  - внизу (20 / mobile 12): «дата · тип» 12/500 `muted` → назва 16/700 (mobile 12);
  - поточна (відкрита) картка — рамка й бейдж номера акцентом;
  - hover — рамка акценту 2 всередину + кадр `scale(1.04)`;
- **модалка:**
  - розміри: desktop 800, `top/bottom 40`, р16, падінги 20; mobile — панель від 120 згори до низу, з ручкою;
  - шапка: ← «4 / 10» (7ch) → … ×; лінія під шапкою лише на desktop;
  - верх: кадр 320 (mobile 150) р12 + інфо по центру. Desktop: бейджі 24/14 (E04 accent; ★, дата, тривалість, «66 votes» — нейтральні) → «MobLand · Season 1» 14/500 `muted` → h2 Fira 48, lh 1. Mobile: поруч з кадром «шоу · сезон» 12 → назва 24/700; бейджі 20/12 окремим рядком під ними;
  - таби: 16 у `nav`, gap 28 (mobile 24), лінія знизу, поточний — білий з акцентною лінією, лічильник `dim`;
  - Overview: опис 16 (mobile 14) / lh 1.6 → `dl` у ряд з переносом (gap 12/24): dt 12/600 капсом `.06em`, dd 14/700 → соцкнопки 40;
  - Cast & crew: h3 24/700 (mobile 20) → 12 → сітка `.prow` 3 колонки (mobile 1), gap 12/20;
  - Media: h3 «Stills» → сітка 4 (mobile 2), gap 16 (12); h3 «Videos» → 2 колонки (mobile 1), прев'ю як на Movie;
  - між блоками 20, заголовок → вміст 12. Внизу прокручуваної області — затухання 80 `surface → transparent`.

## Goals / Non-Goals

**Goals:**
- адреса — єдине джерело стану модалки: SSR, оновлення, Back/Forward, посилання без JS;
- історія без «мертвих» кроків: Back закриває модалку, кроки не множать записів, закриття не залишає записів, що знову її відкривають;
- сторінка сезону й модалка цілком із сервера, документ кешується CDN на добу;
- `Modal` стає придатним для високого вмісту й SSR, не ламаючи відео-модалку деталей.

**Non-Goals:**
- перемикач сезонів на сторінці сезону (на дошках його немає; назад — крихти);
- перегляд кадрів у збільшенні (lightbox): кадри — зображення без дії (Відхилення 4);
- 3D-плівка сезону (зміна 16, `3d-season-film-strip`). Сітка карток — її майбутній fallback;
- зміни в запитах сезону й епізоду, крім бекдропа шоу (D9).

## Decisions

### D1. Стан модалки — `?episode=<n>`, `loader` вантажить епізод

```ts
validateSearch: z.object({ episode: z.int().positive().optional() }),
onError: notFoundOnInvalidSearch,
loaderDeps: ({ search }) => ({ episode: search.episode }),
loader: async ({ context, params, deps }) => {
    const queries = seasonQueries(params.id, params.season, deps.episode);
    const [ season, episode ] = await Promise.all([
        context.queryClient.ensureQueryData(queries.season),
        queries.episode ? context.queryClient.ensureQueryData(queries.episode) : null
    ]);

    return { season, episode };
}
```

- **Чому search param, а не стан компонента:** модалка, яку можна відкрити посиланням, оновити, поділитися нею й закрити кнопкою Back, — це адреса. Те саме дає HTML з відкритою модалкою з сервера й роботу без JS (D5).
- **`?episode=abc`.** Роутер розбирає search як JSON, тож `?episode=2` → `2`, а `abc` → рядок. Zod відхиляє рядок, `1.5` і `0` → `SearchParamError` → `notFoundOnInvalidSearch` → 404, як на списках. `.optional()` без значення за замовчуванням: `stripSearchParams` не потрібен, бо `undefined` в адресу не пишеться.
- **Епізоду немає в сезоні.** `loadEpisode` уже кидає `notFound()` на 404 TMDB, тож окрема перевірка за списком сезону не потрібна. Запити паралельні, бо номер епізоду вже в адресі.
- **`loaderDeps` — рівно `{ episode }`.** Інакше зміна `?episode` не перезапустила б `loader`. Сезон при кроці береться з кешу (`ensureQueryData`, свіжий добу), новий запит — лише епізод.
- **Блокуючий `loader`, а не завантаження всередині модалки.** Навігація до `?episode=2` чекає даних епізоду, і модалка відкривається вже з вмістом, без скелетона. Затримку ховає `defaultPreload: 'intent'`: наведення на картку чи стрілку запускає той самий `loader` наперед. На тачі intent-preload спрацьовує на `touchstart`. Поки крок у модалці чекає даних, модалка лишається з поточним епізодом і `aria-busy` (D4).
- **Альтернативи:**
  - `useQuery` в модалці зі скелетоном. Відкинуто: на SSR модалка була б порожньою, і роутер не дав би 404 на невідомий епізод;
  - `prefetchQuery` без `await` + `useSuspenseQuery` з межею Suspense. Відкинуто: це стрімінг, а проект без нього (page-movie-tv-details, D2).

`seasonQueries(id, season, episode?)` (`src/components/season/seasonQueries.ts`) — фабрика з `getLocale()` у момент виклику, як `similarQueries`. Повертає `{ season, episode: … | null }`.

### D2. Історія: відкриття — push, крок — replace, закриття — back чи replace

| Дія | Навігація | Чому |
|---|---|---|
| картка епізоду | push, `state: { episodeFromSeason: true }` | Back закриває модалку |
| «Previous» / «Next» | replace, `state` переноситься | Back після кроків закриває модалку, а не гортає епізоди назад |
| закриття, `state.episodeFromSeason` | `router.history.back()` | попередній запис — ця ж сторінка без модалки; Back після закриття не відкриє її знову |
| закриття без позначки (пряма адреса, оновлення) | replace на адресу без `episode` | повертатися нікуди, «мертвого» запису немає |

- **Чому `state` історії, а не прапорець у React.** Прапорець пропав би після оновлення сторінки, а історія браузера — ні: після оновлення `?episode=4` попередній запис усе ще сторінка сезону, і `back()` правильний. `state` живе в записі історії, переживає оновлення й Back/Forward і не потрапляє в адресу. Тип — доповнення `HistoryState` з `@tanstack/react-router` (`episodeFromSeason?: boolean`) у `src/router.tsx`.
- **Чому не `useCanGoBack()`.** Він каже лише, чи є куди повертатися в межах застосунку, а не чи там та сама сторінка без модалки. Прийшли на `?episode=2` з іншої сторінки → `back()` повів би геть із сезону.
- **Без прокрутки нагору.** Усі навігації модалки — `resetScroll: false`: зміна search не повинна гортати сторінку під модалкою. Back/Forward відновлює прокрутку сам (`scrollRestoration`).
- **Одне місце для всього цього** — хук `useEpisodeNavigation()` (`src/components/season/`): `episode` з search, `openOptions(n)` і `stepOptions(n)` (опції `<Link>`), `close()`. Картки й стрілки беруть опції, модалка — `close`. 👤-задача (tasks 5.x).

### D3. `Modal`: висока, з сервера, закриття без JS

Зміни в `src/components/ui/Modal.tsx`, поведінка відео-модалки та сама:

1. **`size: 'fit' | 'tall'`** (за замовчуванням `fit`). `tall` — висота `calc(100dvh − 80px)` на desktop і `calc(100dvh − 120px)` на mobile (дошки). Шапка нерухома, тіло прокручується (`overflow-y-auto`, `overscroll-contain`). Знизу затухання 80 — `sticky` псевдоелемент у кінці тіла.
2. **SSR-відкриття.** Поки не відбулася гідратація (`useHydrated()`), `<dialog>` рендериться з атрибутом `open`, якщо `props.open`. Сервер віддає видиму модалку, але ще не модальну: без top layer і `::backdrop`. Після гідратації React знімає атрибут (це не викликає події `close`), а ефект кличе `showModal()`. Ефект залежить від `open` і `hydrated`.
   - Немодальний відкритий діалог стилізується так само, як модальний: `dialog[open]:not(:modal)` у `@layer components` дає `position: fixed`, центр, `z-index` над хедером і замість `::backdrop` тінь `0 0 0 100vmax bg/72`.
   - `html:has(dialog[open])` уже блокує прокрутку сторінки.
3. **Закриття — `<form method="dialog">` з кнопкою «Close».** Браузер закриває діалог без JS. З JS шлях той самий: подія `close` → `onClose`. Esc і клік поза вікном — як і раніше.
4. **`onClose` лише на закриття користувачем.** Коли модалку закриває проп (`open` → `false` після Back), ефект ставить позначку перед `dialog.close()`, а обробник `close` її знімає й `onClose` не кличе. Без цього Back → `close` → `onClose` → ще одна навігація (`back()` двічі). Для `VideoDialog` нічого не змінюється: там `onClose` ідемпотентний.

Альтернативи:
- окремий компонент `EpisodeModal` на своєму `<dialog>`. Відкинуто: дві реалізації фокуса, Esc, backdrop і ручки;
- `closedby="any"`. Відкинуто: Safari не підтримує (`Modal`, наявний коментар).

### D4. Модалка епізоду — `EpisodeDialog`

`src/components/season/EpisodeDialog.tsx` — `Modal size="tall"` з:
- **`controls`:**
  - «Previous episode» / «Next episode» — `IconLink` з `stepOptions(n)` (D2). Без JS це посилання;
  - на краях — неактивна `IconButton`;
  - лічильник `<позиція> / <усього>` — позиція в `season.episodes`, а не номер епізоду;
  - якщо фокус був на стрілці, що після кроку стала неактивною, ефект переводить його на протилежну. Інакше фокус випав би з модалки (spec «Episode modal navigation»);
- **`aria-busy`** на тілі, поки роутер у `pending` з іншим `episode` (`useRouterState`);
- **верх:** кадр (`TmdbImage kind="still"`, `EPISODE_DIALOG_STILL_SIZES`), бейджі, «шоу · сезон», h2 з `id` → `labelledBy`;
- **таби** (D6) з панелями `EpisodeOverview`, `EpisodePeople`, `EpisodeMedia`.

Дані — `useSuspenseQuery(seasonQueries(...).episode)`: `loader` уже поклав їх у кеш.

`SeasonPage` рендерить `EpisodeDialog`, лише коли в адресі є `episode`. Без `episode` модалки немає в DOM, тож і порожнього `<dialog>` немає.

### D5. Без JavaScript

- **Картка й стрілки** — `<a href="?episode=n">` (роутерний `<Link>`). Без JS — новий документ із сервера.
- **Модалка** — `<dialog open>` з сервера (D3.2), поверх сторінки.
- **«Close»** — `<form method="dialog">` (D3.3). Модалка ховається, адреса лишається з `episode`; оновлення відкриє її знову, і це чесно.
- **Таби** — `NO_SCRIPT_CSS` доповнюється: `[data-tabs] [role=tablist]{display:none}` і `@layer base{[data-tabs] [role=tabpanel][hidden]{display:block!important}}`. Видно всі панелі підряд з їхніми заголовками (Cast, Crew, Stills, Videos). Панель Overview заголовка не має, і на дошці його теж немає.
  - Чому друге правило в шарі й з `!important` (уточнено на apply): preflight Tailwind v4 ховає `[hidden]` як `display: none !important` у `@layer base`, а важливе оголошення з шару перемагає будь-яке нешарове, навіть `!important`. У тому ж `base` вирішує специфічність: `[data-tabs] [role=tabpanel][hidden]` (0,3,0) сильніше за `[hidden]:where(…)` (0,1,0).
- **Опис сезону** — `ExpandableText`, без JS текст уже повний.

### D6. Таби модалки — ARIA tabs

`EpisodeTabs` (`src/components/season/`):
- `role="tablist"` з `aria-label` «Episode sections»;
- кнопки `role="tab"`, `aria-selected`, `aria-controls`, roving `tabIndex`; стрілки ←/→ і Home/End переводять вибір і фокус;
- панелі `role="tabpanel"`, неактивні — з атрибутом `hidden`.

Розмітка й вигляд — як на дошці (`nav` з лінією, лічильник `dim`).

- **Список табів** — `episodeTabs(episode)` (`episodeTabList.ts`: ім'я файлу відрізняється від `EpisodeTabs.tsx` не лише регістром — інакше на macOS імпорт `./EpisodeTabs` знаходив би `.ts`), чиста функція: `overview` (опис, ключові посади або посилання), `people` (каст або crew), `media` (кадри або відео). Порожні не повертаються. Лічильники: `people` — рядки Cast + Crew, `media` — кадри + відео.
- **Стан** — `useState` у `EpisodeDialog`, не в адресі: таб — дрібниця перегляду, а не окрема адреса. При кроці лишається, якщо новий епізод має такий таб, інакше — перший наявний.
- **Альтернатива** — якорі-посилання з прокруткою, як `SectionTabs` деталей. Відкинуто: дошки показують таби як перемикач вмісту (дошка на кожен таб), а в модалці з прокруткою якорі плутали б.

### D7. Ключові посади й Crew

`episodeKeyCrew(crew)` (`src/components/season/episodeCrew.ts`), чиста функція з тестом. Обходить `CrewDepartment[]` і повертає посади в порядку дошки:

| Підпис | Посади TMDB (`job`) |
|---|---|
| Directed by | `Director` |
| Written by | `Writer`, `Teleplay`, `Screenplay` |
| Director of Photography | `Director of Photography` |

Ім'я людини — один раз на підпис, кілька людей через кому. Підпис без людей не повертається. `Story` не входить у «Written by»: на дошці «Story» — окремий рядок у Crew, а в Overview — лише сценарист.

`episodeCrewRows(crew)` розгортає відділи в рядки по людині: посади з усіх відділів через кому, порядок — перша поява. Це правило «Crew — список як Cast» з журналу: у модалці відділів немає.

Каст: `Episode.cast` — уже постійні, потім гості з `guest: true` (дані, зміна 2). Підпис рядка: роль, у гостя — «роль · Guest» (`label_guest`).

### D8. Відео грає в модалці, на місці прев'ю

Рішення користувача (2026-12-17): відео з таба Media відтворюється в самій модалці епізоду, без переходу на YouTube.

- **На місці прев'ю.** `EpisodeMedia` тримає `playingKey: string | null` (`useState`). Прев'ю з таким ключем рендерить замість кадру `YouTubePlayer` того ж розміру (16:9, р12), назва й підпис лишаються під ним. Сітка (2 колонки від `md`, 1 на mobile) не змінюється: програвач займає рівно клітинку кадру, без розгортання на всю ширину. Решта — `VideoPreview` з `onOpen={ () => setPlayingKey(video.key) }`. Друге прев'ю замінює ключ, тож перший iframe розмонтовується, і відтворення зупиняється. Одночасно грає одне відео.
- **Зупинка.** Таб, крок і закриття MUST зупиняти відтворення (spec «Episode modal content»). Тому `EpisodeMedia` рендериться лише в активній панелі: неактивна панель Media з `hidden` порожня, коли є JS. Без JS iframe не буває, і всі панелі повні (D5). `EpisodeDialog` дає `EpisodeMedia` `key={ episode }`, тож крок скидає `playingKey`. Закриття розмонтовує всю модалку.
- **`YouTubePlayer`** (`src/components/ui/YouTubePlayer.tsx`) — iframe з `VideoDialog`, винесений без змін: `youtube-nocookie.com/embed/<key>?autoplay=1&rel=0`, `allow` з autoplay і fullscreen, `title` — назва відео. `VideoDialog` бере його ж, тож програвач один на проект.
- **Фокус.** Після активації фокус переходить на iframe програвача (`YouTubePlayer autoFocus` — ефект з внутрішнім ref): клавіатура керує ним одразу, а прев'ю, на якому стояв фокус, зникло.
- **Без JS** — `VideoPreview` лишається посиланням на YouTube, як скрізь.

Альтернативи:
- **друга модалка (`VideoDialog`) поверх модалки епізоду.** Відкинуто: Esc закривав би їх по одній, шапки й ручки дублювалися б, на mobile панель була б поверх панелі;
- **окремий «режим відео» модалки** (програвач замість вмісту + «назад до епізоду»). Відкинуто: ще один стан навігації всередині модалки, а програвач на місці прев'ю дає те саме без нього;
- **посилання на YouTube.** Відкинуто користувачем.

### D9. Бекдроп шоу в сезоні

`showWithSeasonRaw` + `backdrop_path: text`, `show.backdropPath` у `toSeason`. Той самий запит, ~50 байтів. Тест `tv.test.ts` — бекдроп з фікстури. Дельта `tmdb-data` («Operations»).

### D10. Розклад сторінки й картки

- **`SeasonPage`** (`src/components/season/SeasonPage.tsx`): `SeasonHero` → `section` з `SectionTitle` «Episodes» → `EpisodeGrid` → `EpisodeDialog`, якщо є `episode`.
- **`SeasonHero`** — свій компонент на тих самих цеглинах, що `DetailsHero`: `hero-shade`, `HeroPoster`, `Breadcrumbs`, `Badge`, `ExpandableText`. Статистики, творців і кнопок там немає, тож узагальнювати `DetailsHero` пропсами — гірше, ніж 80 рядків розмітки.
  - Mobile — та сама сітка `[136px_1fr]`: постер | бейджі + h1. Опис — окремим рядком `col-span-2` під hero.
  - Desktop — опис у колонці інфо, `ExpandableText lines={5} mdLines={9}`. Одна розмітка, позиція міняється класами, як у `DetailsHero`.
- **`EpisodeCard`** — `<Link>` з `openOptions(n)`, `preload` intent за замовчуванням роутера.
  - Порядок у DOM: назва → «дата · тип» → бейджі (номер, ★, тривалість). Доступне ім'я починається з назви, а бейджі позиціоновані абсолютно, тож на вигляд це не впливає.
  - Кадр — `TmdbImage kind="still"`, `alt=""`, `EPISODE_CARD_SIZES`. Перший ряд — `priority`: перші 4 картки (`EPISODE_FIRST_ROW = 4` поруч із сіткою; `FIRST_ROW` з `cards/grid.ts` — 5, для сітки постерів).
  - Поточна картка — `data-current` → рамка й бейдж акцентом.
- **`EpisodeGrid`** — `<ol>`: 2 колонки → `md:3` → `lg:4`. Журнал фіксує 4 і 2, а 3 на 768 — Відхилення 5.
- **Розміри картинок** (`imageSizes.ts`):
  - `EPISODE_CARD_SIZES`: `(min-width: xl) 302px, (min-width: lg) 23vw, (min-width: md) 31vw, 50vw`;
  - `EPISODE_DIALOG_STILL_SIZES`: `(min-width: md) 320px, 150px`;
  - `EPISODE_STILL_GRID_SIZES`: `(min-width: md) 178px, 50vw`.

  У `still` найбільша ширина — w300 (без `original`, app-shell D6). Тому на 2x-екранах кадр модалки 320 трохи м'якший (Risks).

### D11. Документ

```ts
head: ({ loaderData, params }) => {
    if (!loaderData) return {};
    const seasonTitle = `${ show.title }: ${ seasonName }`;
    return {
        meta: seo({
            title: loaderData.episode ? `${ loaderData.episode.name } — ${ seasonTitle }` : seasonTitle,
            description: m.page_season_description({ season: params.season, title: show.title })
        }),
        links: posterPath ? [ tmdbPreloadLink({ kind: 'poster', path: posterPath, sizes: HERO_POSTER_SIZES }) ] : []
    };
}
```

- `seasonName` — `seasonTitle(season)`: `season.name`, а порожнє — «Season N» / «Specials» (`seasonLabel`, `seasonQueries.ts`).
- `head` перераховується після кожного `loader`, тож заголовок іде за модалкою (відкриття, крок, закриття).

### D12. Повідомлення

Нові ключі в обидва файли (en / uk):

| Ключ | en | uk |
|---|---|---|
| `section_episodes` | Episodes | Епізоди |
| `label_season` | Season {season} | Сезон {season} |
| `label_specials` | Specials | Спецвипуски |
| `label_episode_code` | E{number} | Е{number} |
| `label_guest` | Guest | Гість |
| `tab_cast_crew` | Cast & crew | Актори й знімальна група |
| `tab_media` | Media | Медіа |
| `section_stills` | Stills | Кадри |
| `field_directed_by` | Directed by | Режисер |
| `field_written_by` | Written by | Сценарій |
| `field_director_of_photography` | Director of Photography | Оператор-постановник |
| `a11y_previous_episode` | Previous episode | Попередній епізод |
| `a11y_next_episode` | Next episode | Наступний епізод |
| `a11y_episode_sections` | Episode sections | Розділи епізоду |

- `number` у `label_episode_code` — рядок із двох цифр (`01`).
- Наявні ключі беруться як є: `section_overview` (таб Overview), `section_cast`, `section_crew` і `section_videos` (заголовки груп), `count_votes`, `episode_type_*`, `page_season_description`.
- Префікс `tab_` новий: додати його в перелік префіксів у CLAUDE.md.

### D13. Фікстури й мок e2e

- **`scripts/record-tmdb-fixtures.ts`:** `tv-1396-s1e2` (en, uk), з тими ж параметрами, що в `loadEpisode`. Схема в `fixtures.test.ts` — `episode(locale)`.
- **Наявні фікстури сезону** перезаписати тим самим прогоном: схема тепер читає `backdrop_path`. Поле в шоу є завжди, тож нових записів не треба.
- **Сценарію мока для «порожніх табів» немає.** Порожні таби й групи перевіряє RTL на зрізах фікстури S1E1 (D14): так дешевше, ніж окремий сценарій для e2e, а поведінка — чиста функція `episodeTabs` плюс рендер.

### D14. Тести

- **Vitest, роут (червоні для 👤 4.x)** — `src/routes/tv-shows/$id_.season.$season.test.ts`, опції як чисті функції, за зразком `movies/$id_.similar.test.ts`:
  - `validateSearch`: `{}` → `{}`, `{ episode: 2 }` → `{ episode: 2 }`, `'abc'` / `0` / `1.5` → кидає; `onError` → `notFound()`;
  - `loaderDeps`;
  - `loader` з підставним `ensureQueryData` (MSW):
    - без `episode` — лише `season`;
    - з `episode` — `season` і `episode` разом, поки жоден проміс не відпущено;
    - повертає `{ season, episode }`;
    - епізод 99 → `notFound()`;
  - `head`: сезон, епізод, uk, `{}` без `loaderData`.
- **Vitest, решта:**
  - `seasonQueries` (ключі, мова в момент виклику);
  - `episodeKeyCrew`, `episodeCrewRows`, `episodeTabs` (чисті функції на фікстурі S1E1 і її зрізах);
  - `Modal` (`tall`; `open` з атрибутом до гідратації; закриття через форму кличе `onClose`; закриття пропом — ні);
  - `EpisodeCard` (DOM-порядок і доступне ім'я, без `null`-бейджів, посилання `?episode=1`);
  - `EpisodeDialog` (лічильник, неактивні краї, таби й клавіші, порожні таби);
  - `EpisodeMedia` (програвач на місці прев'ю, одне відео за раз, зупинка при зміні таба) і `YouTubePlayer`;
  - `SeasonHero` (крихти, бейджі, h1, Specials).
- **Playwright `tests/e2e/season.spec.ts`:**
  - вміст en / uk, desktop / mobile;
  - відео в модалці: без iframe до кліку, програвач на місці прев'ю, без нової вкладки, зупинка на кроці;
  - відкриття карткою без прокрутки, пряма адреса, кроки, Back, закриття (усі чотири сценарії історії);
  - фокус після закриття;
  - `<title>` за модалкою;
  - 404 SSR і клієнтський;
  - CDN-заголовок;
  - без JS (картка → модалка, «Next», «Close», усі панелі видно).

## Відхилення від дошок

1. **Дата — `formatDate` (`long`), а не «Mar 30, 2025».** Дати в проекті одного формату (деталі, відгуки). Дошка — ілюстрація.
2. **Тривалість — `formatRuntime`** («59m» / «59 хв»), а не «54 min», як у статистиці деталей.
3. **Відео грає на місці свого прев'ю** (D8). Дошка `EpisodeModalMedia` показує лише прев'ю, а журнал каже «Videos як на Movie», де відео відкривається в окремій модалці. Друга модалка поверх модалки епізоду — гірше (D8, альтернативи), тож програвач стає на місце прев'ю.
4. **Кадри без дії.** Дошка дає `.still` hover (рамка, scale) і курсор-руку, але що відбувається по кліку, не каже, а TMDB віддає кадр не ширше w300 без `original`. Кадр без дії не має hover-ефекту, щоб не обіцяти клік. Повернутися — разом з lightbox галереї людини (зміна 10), якщо там з'явиться спільний перегляд.
5. **3 колонки епізодів на 768–1023.** На 768 у 4 колонки картка ~164 px, і назва 16 на кадрі не вміщується.
6. **Desktop-опис сезону обрізається на 9 рядках** з «Read more», як Overview деталей. На дошці він короткий і повний.

## Risks / Trade-offs

**Розмір HTML** (заміряно на apply, `yarn dev` на фікстурах мока, `curl | wc -c` і `| gzip -9 | wc -c`):

| Адреса | HTML | gzip |
|---|---|---|
| `/tv-shows/1396/season/1` | 39 904 | 6 895 |
| `/tv-shows/1396/season/1?episode=1` | 108 308 | 16 371 |
| `/tv-shows/1396` (для порівняння) | 191 215 | 28 235 |

Модалка з усіма панелями (каст і гості, crew, 12 кадрів, 14 відео) додає ~68 КБ (~9.5 КБ gzip): це розмітка й дегідратований кеш епізоду. Менше за сторінку серіалу, тож не обрізаємо.

- **[Блокуючий крок між епізодами на повільній мережі]** Модалка чекає `loader`, а смуга прогресу сховалася під backdrop. → `aria-busy` + приглушення тіла модалки (`opacity`) під час `pending`; intent-preload на стрілках.
  - Уточнено на apply: якщо крок триває довше `defaultPendingMs` (1 с), роутер показує `defaultPendingComponent` на місці матчу сезону (`offerPending`, router-core 1.172), тобто сторінку завантаження замість сторінки з модалкою. Без нього модалка лишалася б зі старим вмістом. Зазвичай не спрацьовує: епізод уже в кеші після intent-preload. Якщо заважатиме — `pendingMs` роуту сезону, але тоді першому переходу на сезон теж не буде сторінки завантаження.
- **[Помилка запиту епізоду валить сторінку сезону]** `ensureQueryData` кидає, і `?episode=3` з 500 від TMDB показує сторінку помилки. «Try again» перезапитує. → Прийнято: адреса — це епізод; та сама модель, що на деталях з деталями.
- **[Intent-preload на сітці]** Курсор над 10 картками дає 10 запитів епізодів. → Кожен кешується (CDN добу, Query добу), відповіді невеликі; той, кого відкрили, — вже в кеші. Якщо заважатиме, поставити картці `preload={false}`, а стрілкам лишити.
- **[SSR-відкрита модалка до гідратації — немодальна]** До гідратації Tab може вийти за її межі, Esc не працює. → Вікно — секунди. Без JS це й так поведінка `<dialog open>`, а «Close» працює.
- **[Кадри м'які на 2x]** `still` максимум w300. → Прийнято: `original` — мегабайти (O11).
- **[`history.back()` асинхронний]** Між `back()` і popstate модалка ще відкрита. → `close()` спершу закриває `<dialog>` (подія від користувача), адреса оновлюється слідом. Повторне `onClose` відсікає D3.4.

## Migration Plan

Немає: заглушка замінюється сторінкою, адреса та сама. Деплой — preview PR, `node scripts/check-deploy.ts <url>` з новими перевірками (`/tv-shows/1396/season/1`, `?episode=1`). Окремо — відкладений `check-deploy` продакшну зі зміни 8, коли Netlify відновить сайт.

## Що тут вчити

- **Search params як стан UI.** Модалка, яку можна відкрити посиланням, оновити й закрити кнопкою Back, — це адреса. `validateSearch` з необов'язковим полем, `loaderDeps` і `loader`, що вантажить дані лише коли поле є. Документація: [Search Params](https://tanstack.com/router/latest/docs/framework/react/guide/search-params), [Data Loading → loaderDeps](https://tanstack.com/router/latest/docs/framework/react/guide/data-loading#using-loaderdeps-to-access-search-params). Дивись D1 і роут сезону.
- **Історія браузера: push, replace, back і `state`.** Що лягає в адресу (поділитися, SSR), а що — у запис історії (як сюди потрапили). Документація: [Navigation → `replace`, `resetScroll`, `state`](https://tanstack.com/router/latest/docs/framework/react/guide/navigation), [Type Safety → HistoryState](https://tanstack.com/router/latest/docs/framework/react/guide/type-safety), [History API state (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/History/state). Дивись D2 і `useEpisodeNavigation`.
- **Preload за наміром.** Чому блокуючий `loader` не відчувається повільним. Документація: [Preloading](https://tanstack.com/router/latest/docs/framework/react/guide/preloading). Дивись D1.
- **`<dialog>`: модальний і немодальний, `<form method="dialog">`, події `close`.** Як модалка живе з сервера й без JS. Документація: [`<dialog>` (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog), [`:modal`](https://developer.mozilla.org/en-US/docs/Web/CSS/:modal). Дивись D3.
- **ARIA tabs.** Roving tabindex, `aria-selected`, `hidden` на панелях. Документація: [WAI-ARIA APG — Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/). Дивись D6.
