## Context

Мотивація — `proposal.md`. Вимоги — `specs/person-page/spec.md`.

**Стан після `page-season-episode-modal`:**
- `src/routes/people/$id.tsx` — заглушка без `params`, `loader` і `head`. На неї ведуть `PersonTile`, `PersonCard`, `PersonRow` (`id` рядком).
- Дані готові (`src/tmdb/person.ts`, `schemas/person.ts`): один запит з `combined_credits,external_ids,images,translations`, клас `details`. `Person`: `name`, `department`, `biography` (з en-фолбеком), `birthday`, `deathday`, `placeOfBirth`, `alsoKnownAs`, `profilePath`, `adult`, `homepage`, `socialLinks`, `photos` (`score`, `voteCount`), `filmography: { cast: CastCredit[], crew: { department, credits }[] }` — без дублів, від нових, без дати в кінці; `episodeCount` для TV.
- Фікстура `person-17288` (en, uk): 86 ролей (61 фільм, 25 серіалів; ~23 — «Self» у шоу), 15 записів Production, 21 фото (голоси є в 10), без `homepage` і `deathday`. Люди в тренді — `trending-person-day`.
- Готове для перевикористання: `HeroPoster`, `hero-shade`, `Breadcrumbs`, `Badge`, `SocialLinks` (TikTok і YouTube уже є), `ExpandableText`, `Facts`, `SectionTitle`, `CardRow variant="people"` + `PersonTile`, `IconButton`, `ImageBadge`, `useHeroCarousel`, `PosterRing` як зразок.

**Канвас «Filmoteka Redesign» `1797513269-af31`** (2026-12-18). Дошки `Person`, `MobilePerson`, `PersonGallery`, `R3F`; журнал `handoff`, `handoff2`. Що береться:
- **hero** як у Movie/TV: фото фоном (`center 20%`) під `hero-shade`; фото 350 × 525 / 136 × 204 з нахилом; колонка gap 20: бейджі (24/14, mobile 20/12) → h1 88 / 36 капсом → соцмережі 40. На mobile соцмережі — під рядом фото, на всю ширину;
- **Biography + факти:** через 20 під hero, ряд з проміжком 100, `dl` від 380;
- **фільмографія:** 40 від попереднього; h2 → 20 → h3 24/700 (mobile 20) з лічильником `dim` → 12 → сітка `minmax(380px, 1fr)`, gap 12 (mobile — стовпчик, gap 8); між відділами 20. Рядок `.rowcard`: падінг і gap 12 / 8, р12, `surface`, рамка `white/6`, hover `raised` + `white/12`; постер 44 × 66 р12; назва 16 / 14 в один рядок; «as …» 12/500 `muted`; справа тип (20/12 accent) і рік 12/700;
- **галерея:** межі й gap — таблиця D5. Кільце: панель 331 / 278 з радіальним фоном, перспектива 700, фото 160 × 240 / 124 × 186, маска країв 12 %, похитування ±7° за 8 с, стрілки й «1 / 12» — 20 від низу;
- **Trending today:** `people-row` (6 у ряду), «All trending people today».

## Goals / Non-Goals

**Goals:**
- уся сторінка — з HTML сервера; вміст не губиться без JS;
- вага DOM не залежить від довжини фільмографії;
- вибір «ряд чи кільце» — без стрибка після гідратації;
- `PersonPage` з плоскими списками — готовий fallback для зміни 15.

**Non-Goals:**
- карта кар'єри (панель «сузір'я» на дошках) і її сегменти Acting / Producing — зміна 15. Дошка R3F каже, що звичайний список лишається під сценою, тож цей список і є fallback;
- перегляд фото у збільшенні, свайп кільця, клік по бічному фото: на дошках лише стрілки й hover;
- приховування чи окрема група ролей «Self»;
- переклад посад crew (`i18n-routing`, Non-Goals);
- перевірка деплою: немає доступу до Netlify.

## Decisions

### D1. Роут і запити

```ts
loader: async ({ context, params }) => {
    const queries = personQueries(params.id);
    const [ person ] = await Promise.all([
        context.queryClient.ensureQueryData(queries.person),
        context.queryClient.ensureQueryData(queries.trending)
    ]);

    return person;
}
```

- `params` — `parseId` і `stringify`, як на `/movies/$id`. `id` стає числом, тому три картки людей передають його без `String(…)`.
- `personQueries(id)` (`src/components/person/personQueries.ts`) — фабрика з `getLocale()` у момент виклику. Вхід трендів — рівно `{ type: 'person', time: 'day', page: 1, locale }`, як на головній і в `/trending?type=person`.
- Обидва запити — `ensureQueryData`, як деталі й тренди на Movie: CDN-клас документа не залежить від того, чи вдалися тренди.
- `head` — з `loaderData`, без нього `{}`; preload фото — `tmdbPreloadLink({ kind: 'profile', …, sizes: HERO_POSTER_SIZES })`.
- `<PersonPage key={ id } />`: перехід між людьми — той самий роут, і без `key` позиція кільця й розгорнуті відділи дісталися б наступній людині. Альтернатива — `key` на кожній секції зі станом; відкинуто, бо легко забути.

### D2. Hero — `PersonHero`

Свій компонент на цеглинах `SeasonHero`: ті самі класи сітки, інші частини. `HeroPoster` отримує `kind?: 'poster' | 'profile'` (за замовчуванням `poster`) і `fallback?: ReactNode` — для людини це `Initials`.

Фон і фото hero — той самий файл з набору `profile` (w45, w185, h632). На екранах 2x обидва `sizes` вибирають h632, тож це одне завантаження (O11). Фон розтягнутий і м'який, але під затемненням .85+ цього не видно; `original` не беремо.

### D3. Біографія і факти

Розклад `Overview` («текст + `Facts`», перенесення, кліпи 5 / 9) виноситься в `src/components/details/TextWithFacts.tsx` (`title`, `text`, `facts`). `Overview` і `PersonPage` лише передають дані. Альтернатива — копія в `person/`; відкинуто: ~40 рядків однакових класів.

`personFacts(person, locale)` — чиста функція, повертає `Fact[]`. Тип `Fact` отримує `wide?: boolean`, `Facts` дає `col-span-2` за ним (у `WebSite` — теж `wide`). Широкі: місце народження, інші імена (через « · »), сайт.

### D4. Фільмографія

- **`filmographyGroups(person)`** — чиста функція: `{ key, department, credits: { card, kind: 'cast' | 'crew', roles: string | null, episodeCount }[] }[]`. Порядок: `person.department`, Acting, решта за кількістю. Сортування в групі вже зробили дані.
- **`CreditRow`** — `<Link>` на тайтл. Порядок у DOM: назва → «as … · N episodes» → тип → рік; між частинами — `{ ' ' }`, щоб слова в доступному імені не злипалися. Кількість епізодів (`count_episodes`) на дошці відсутня, але `tmdb-data` («Merged credits») вимагає її в даних, а «View model instead of raw TMDB» забороняє віддавати поля, яких не показуємо. Тож показуємо.
- **Згортання (O16).** React рендерить перші 12 рядків (`VISIBLE = 12`: 4 ряди по 3 на xl), «Show more» — решту.
  - Чому не CSS, як `crew-folded` у Crew: там десятки людей, тут бувають 500+ рядків, і приховані `<Link>` усе одно коштували б DOM і гідратації.
  - Чому не server fn із дотягуванням: дані вже приходять одним запитом TMDB.
- **Без JS** решта рядків лежить у `<noscript>` другим списком під першим. React рендерить вміст `noscript` лише на сервері, а браузер з увімкненим JS бачить його як текст: ні DOM, ні запитів по картинки. Ціна — байти HTML, заміряти на apply (Risks).
- **Розгорнуті рядки** — `content-visibility: auto` з `contain-intrinsic-size: auto 92px` (mobile 84) в утиліті `credit-lazy`. Вона обрізає все за межами рядка, тому обводка фокуса `CreditRow` — всередину (`-outline-offset-2`).

### D5. Галерея: ряд чи кільце — CSS

Межа залежить від ширини, якої сервер не знає. `galleryRowFrom(count)` — чиста функція, повертає брейкпоінт, з якого все вміщується в ряд:

| Фото | Ряд | Кільце |
|---|---|---|
| 2–3 | завжди | — |
| 4–5 | від `md` | нижче `md` |
| 6 | від `lg` | нижче `lg` |
| 7–8 | від `xl` | нижче `xl` |
| 9+ | — | завжди |

Коли потрібні обидва вигляди (4–8 фото), рендеряться обидва, а зайвий ховає `display: none` (`hidden md:grid` / `md:hidden`): HTML однаковий на сервері й у браузері, картинки в прихованому — `lazy`, тож не вантажаться. Альтернатива — `matchMedia` після гідратації; відкинуто: стрибок висоти й дві різні розмітки.

Ряд — `<ul>` сіткою 3 / 5 / 6 / 8 колонок, gap 8, від `lg` 12. `alt` — «Michael Fassbender, photo 1».

### D6. Кільце — `PhotoRing`

За зразком `PosterRing`, але увігнуте: глядач усередині, фото стоять перед ним дугою.

- **Геометрія.** Слот: `rotateY(−θ · p) translateZ(−R)`, кільце: `rotateY(θ · position)` з переходом 0.8 с, обгортка: `translateZ(D)` + `animate-pan`. Від'ємний кут ставить наступне фото праворуч. Desktop `θ` 15.5°, `R` 620, `D` 580; mobile 18°, 420, 380 — CSS-змінні з `md:`, як `--ring-radius` у `PosterRing`. Подвійний розворот (`rotateY(180deg)` + `scaleX(-1)`) з дошки зайвий: разом вони дають тотожність.
- **Вікно, а не коло.** 360 / 15.5 — не ціле, тож слоти за залишком, як `ringSlots`, не зійдуться. `ringWindow(position, total)` дає позиції від −5 до +5 навколо поточної з індексом `mod(p, total)`; ключ React — сама позиція `p`, необмежена. За крок одне фото зникає, одне з'являється, обидва за краєм екрана: на `±4` фото вже поза панеллю 1280 (проєкція ≈ 930 px від центру). Запас у дві позиції ховає заміну й при швидких кліках.
- **Фото менше, ніж місць** (4–8 на вузьких екранах) — повторюються, як на справжньому колі.
- **Стан** — `useHeroCarousel({ total, canAutoplay: false })`: та сама необмежена `position`, `index`, `lastChange`. Окремий хук повторив би його без таймера.
- **`mod`** — третя копія залишку; виносимо в `src/lib/mod.ts`, `ringSlots` і `useHeroCarousel` беруть його ж.
- **Маска країв** — вбудована `mask-x-from-88%` (ті самі 12 % з дошки), власна утиліта не потрібна.
- **Hover.** На відміну від `PosterRing`, кільце приймає курсор: `scale-105`, рамка лампи, знизу ★ і голоси. Похитування на hover спиняється, щоб фото не тікало з-під курсора. Слот має `transform-3d`: без нього Chromium обрізає збільшене фото по межах шару слота (знайдено на звірці з дошками).
- **Доступність.** Кільце `aria-hidden`; поруч `sr-only` live-область «Photo N of M»: `off` спочатку, `polite` після дії (як hero головної). Стрілки — після гідратації, позиціоновані абсолютно, тож нічого не зсувають.
- **Без JS** — `<noscript>` із сіткою всіх фото, а `[data-photo-ring]` ховає `NO_SCRIPT_CSS`. Для 4–8 фото так само: `data-photo-row` ховається, щоб фото не дублювалися.
- **Зміна 15 чи 13 кільця не чіпає**: на дошці R3F галереї немає.

### D7. Trending today

`TrendingPeople` — `CardRow variant="people"` з `PersonTile`, підпис — відділ; під ним `ButtonLink` на `/trending?type=person`. На mobile дошка показує медіа-картки «Person · Acting», беремо плитки й тут: той самий компонент, що на головній.

### D8. Повідомлення

| Ключ | en | uk |
|---|---|---|
| `section_biography` | Biography | Біографія |
| `section_filmography` | Filmography | Фільмографія |
| `fact_birthday` | Birthday | Дата народження |
| `fact_deathday` | Deathday | Дата смерті |
| `fact_place_of_birth` | Place of birth | Місце народження |
| `fact_also_known_as` | Also known as | Також відомі як |
| `action_all_trending_people_today` | All trending people today | Усі люди в тренді сьогодні |
| `a11y_photo` | {name}, photo {number} | {name}, фото {number} |
| `a11y_photo_position` | Photo {number} of {total} | Фото {number} з {total} |
| `a11y_photo_carousel` | Photo gallery carousel | Карусель фотогалереї |
| `a11y_previous_photo` | Previous photo | Попереднє фото |
| `a11y_next_photo` | Next photo | Наступне фото |

- `fact_also_known_as` uk у множині: «Також відомий як» припускав би рід людини.
- `page_person_description`: «Detailed information about {title}. Photo gallery, filmography.» / «Детальна інформація про {title}. Фотогалерея, фільмографія.»
- Зайві `section_career`, `section_acting`, `section_producing` видаляються.

### D9. Тести

- **Vitest, роут** — `src/routes/people/$id.test.ts` за зразком `movies/$id.test.ts`: `parse` / `stringify`, паралельні два запити, uk-ключі, `head` з фото, без фото й без `loaderData`.
- **Чисті функції:** `personQueries`, `personFacts`, `filmographyGroups`, `galleryRowFrom`, `ringWindow`, `mod`.
- **RTL:** `PersonHero`, `CreditRow`, `Filmography` (12 → усі → 12, серверний рендер має решту в `noscript`), `PhotoRow`, `PhotoRing`, `PhotoGallery`, `PersonPage`; наявні тести `Overview`, `HeroPoster`, `PosterRing` лишаються зеленими.
- **Playwright** `tests/e2e/person.spec.ts`. Межі «ряд / кільце» в jsdom не видно, тож потрібен сценарій мока `PERSON_SIX_PHOTOS_ID` (17288 з шістьма фото). Клієнтський 404 — посилання «Missing person» в `/e2e-titled`.

## Відхилення від дошок

1. **«Filmography» замість «Acting and producing career»** і справжні відділи замість «Producing». Для режисерки чи оператора підпис дошки неправдивий; це той самий баг 5.5.
2. **Карти кар'єри й сегментів немає** — зміна 15 (Non-Goals).
3. **12 рядків відділу + «Show more».** Дошка показує 10 ролей цілком, у справжніх людей їх сотні (O16).
4. **Кількість епізодів** у рядку серіалу (D4).
5. **Місце народження на всю ширину й на mobile:** справжні значення довші за «Heidelberg».
6. **Дата — `formatDate`**, «Read more» під текстом, соцмережі з рамкою — як на решті сторінок.
7. **Плитки людей на mobile** замість медіа-карток (D7).
8. **Роль — до двох рядків:** у справжніх людей персонажів буває кілька («Brandon 'Martian' Colby / Paul Lewis · 20 episodes»), і на 390 один рядок їх обрізав би.
9. **Панель фактів — за своїм вмістом,** а не на висоту тексту (рішення користувача 2026-12-18): розгорнута біографія чи опис розтягували її порожньою. Діє на всіх сторінках з `TextWithFacts` — фільм, серіал, людина.
10. **Курсор-рука на фото галереї,** у ряду й у кільці (рішення користувача 2026-12-18), хоча клік нічого не робить: перегляду у збільшенні немає (Non-Goals).
11. **Колонки фільмографії — 1 / md 2 / xl 3** (рішення користувача 2026-12-18) замість `minmax(380px, 1fr)` дошки: на 768 та давала одну колонку. На 1440 вигляд той самий.

Звірка в браузері (2026-12-18, chromium, 1440 / 1024 / 768 / 390): інших розбіжностей немає, консоль без помилок гідратації.

## Risks / Trade-offs

- **[HTML росте через `<noscript>` і кеш]** Решта рядків є і в розмітці, і в дегідратованих даних. → Розмітка однотипна й добре стискається. Замір на збірці (2026-12-18, `yarn preview`, gzip −9; `<noscript>` — рядки фільмографії й сітка фото): `/people/17288` — 268 КБ / 31,3 КБ gzip, без `<noscript>` — 129 КБ / 23,5 КБ; `/uk/people/17288` — 271 / 32,1 проти 130 / 23,6. Різниця 7,9–8,5 КБ gzip менша за поріг 15 КБ, тож рядки в `noscript` повні.
- **[Подвійна розмітка галереї]** Для 4–8 фото. → Щонайбільше 8 + 11 картинок, приховані не вантажаться.
- **[Playwright WebKit на macOS не рендерить `preserve-3d`]** → e2e перевіряє лічильник і режим, а не геометрію; вигляд у Safari — вручну.
- **[`content-visibility` змінює висоту прокрутки]** → `contain-intrinsic-size: auto` запам'ятовує справжню висоту; рядки майже однакові.
- **[«Self» у ток-шоу змішане з ролями]** → Так віддає TMDB; сортування за датою лишає їх між ролями. Окрема група — за бажанням користувача.
- **[`String(id)` → число в трьох картках]** → Помилку ловить `tsc`, адреси — наявні тести карток.

## Migration Plan

Немає: заглушка замінюється сторінкою, адреса та сама. Перевірки людини додаються в `scripts/check-deploy.ts`; прогін на продакшні відкладено разом зі змінами 8 і 9, доки немає доступу до Netlify.

## Що тут вчити

- **`key` як скидання стану.** Перехід між `/people/1` і `/people/2` не розмонтовує компонент роуту. Документація: [Preserving and Resetting State](https://react.dev/learn/preserving-and-resetting-state). Дивись D1.
- **CSS 3D: випукле й увігнуте кільце.** Порядок `rotateY` і `translateZ`, знак радіуса, перспектива. Документація: [`transform-style` (MDN)](https://developer.mozilla.org/en-US/docs/Web/CSS/transform-style), [`perspective`](https://developer.mozilla.org/en-US/docs/Web/CSS/perspective). Порівняй `PosterRing` і `PhotoRing` — та сама математика буде в зміні 13.
- **Ключі React як позиції.** Чому в `ringWindow` ключ — необмежена позиція, а в `ringSlots` — номер слота. Дивись D6.
- **`<noscript>` у React.** Вміст є в HTML, але не в DOM браузера з JS. Документація: [`<noscript>` (MDN)](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/noscript). Дивись D4.
- **`content-visibility`.** Документація: [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/content-visibility). Дивись D4.
