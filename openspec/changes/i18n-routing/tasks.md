## 1. Дизайн

- [x] 1.1 🤖 Оновити перемикач мови на канвасі «Filmoteka Redesign» (рішення користувача 2026-12-11; design.md, D4).
  - На всіх 36 дошках (design.md рахував 33) із `aria-label="Language switcher: English"` (Main, Mobile, Movies, TVShows, People, Trending, Detail, TVShow, Season, Similar, SimilarTV, Person, Search, SearchEmpty, NotFound, Error, Loading, Projector і їхні Mobile-варіанти):
    - кнопку `<button …>EN</button>` замінити на посилання з видимим `UK`, доступним ім'ям «UK — Українська», `hreflang="uk"` і `lang="uk"`;
    - вигляд — за журналом; радіус лишився 12: новіший запис журналу (3.12) — «усі кнопки 40 хедера — 12», «р8» у загальному рядку застарів (design.md, Context, D4).
  - Додати нотатку в журнал (`project/canvas.json`): «Перемикач мови показує цільову мову (UK на en-сторінці, EN на uk), це посилання, а не кнопка; доступне ім'я — «UK — Українська» (баг 9.1)».
  - Перед правкою — `list_files` і `SKILL.md` канвасу. Правки — `edit_version` по файлу.

  Перевірка — `grep 'Language switcher: English'` по свіжо прочитаних дошках нічого не знаходить, у журналі є нотатка. Нову версію канвасу записати в design.md (Context).

## 2. Paraglide: каркас і наскрізний смоук

- [x] 2.1 🤖 Встановити `@inlang/paraglide-js@3.5.1` (dev) і створити:
  - `project.inlang/settings.json` (D5);
  - `messages/{en,uk}.json` з одним повідомленням `language_name`;
  - `paraglide.options.ts` (D1);
  - `scripts/compile-messages.ts`;
  - скрипти `i18n:compile`, `postinstall`, префікс у `check` (D10);
  - `globalIgnores(['src/paraglide/**'])` в ESLint.

  Перевірка — `yarn i18n:compile` створює `src/paraglide/{runtime,messages,server}.js` з `.d.ts`; `git status` не показує `src/paraglide/`; `yarn check` зелений.
- [x] 2.2 🤖 Червоні e2e `tests/e2e/i18n.spec.ts` за spec `i18n` і змінами `document-shell`:
  - `/` → `lang="en"`, `/uk` → `lang="uk"` (з JS і без);
  - `/uk/this-page-does-not-exist` → `lang="uk"`;
  - `/de` → 404, `lang="en"`;
  - редиректи `/en?page=2` → `/?page=2`, `/UK` → `/uk`, `/uk/` → `/uk`;
  - `Accept-Language: uk` на `/` → англійська, без `Set-Cookie`, `Vary` без `Cookie`/`Accept-Language`;
  - `/uk` показує українські назви з фікстури `movie/popular.uk`;
  - `<Link>` на `/uk` має `href` з `/uk`;
  - `og:url`/`og:locale` на `/` і `/uk?page=2` (і після клієнтської навігації — рівно один `og:url`);
  - консоль без hydration-помилок на `/` і `/uk` у chromium і webkit.

  Сценарії перемикача — окремо, в 6.1. Перевірка — `yarn test:e2e i18n` червоний на відсутніх `lang="uk"`, редиректах і даних, а не на синтаксисі.
- [x] 2.3 🤖 Межа мови (D1, D2, D3, D8):
  - плагін у `vite.config.ts` (перед `tanstackStart()`) і `vitest.config.ts`;
  - `paraglideMiddleware` в `src/server.ts`;
  - `rewrite` у `src/router.tsx`;
  - `<html lang={getLocale()}>` у `__root.tsx`.

  У коментарях — чому стратегія без cookie й `Accept-Language` і чому `getLocale()` не можна кликати на рівні модуля. Перевірка — e2e з 2.2 на `lang`, редиректи й `Accept-Language` зелені; `curl -s localhost:3000/uk | grep '<html lang="uk"'`; `yarn check` зелений. Якщо 3.5 не злітає — відкат на `^2.4` (Risks).
- [x] 2.4 🤖 `src/lib/locale.ts`:
  - `LOCALES` і `Locale` — з рантайму Paraglide;
  - `tmdbLanguage()` лишається;
  - новий `ogLocale()`.

  Тест `locale.test.ts`: набір `['en', 'uk']`, `tmdbLanguage` і `ogLocale` визначені для кожної мови з набору. Перевірка — `yarn check` зелений (зокрема тести `src/tmdb/*`, які беруть `locale` з `input.ts`).
- [x] 2.5 🤖 Заглушка `/` бере мову з URL (D2): фабрика `popularMovies(getLocale())` усередині `loader` і компонента. Перевірка — e2e «`/uk` показує українські назви» зелений; `yarn check` зелений.

## 3. Документ: `og:url` і `og:locale`

- [x] 3.1 🤖 Червоні тести `seo.test.ts`: `seo({ appUrl, url, locale })` дає `og:url` (абсолютний, із search) і `og:locale` (`en_US` / `uk_UA`); без `url` тегу `og:url` немає. Перевірка — тест червоний на відсутніх тегах.
- [x] 3.2 🤖 `seo()` з `url`/`locale` і кореневий `head({ matches, loaderData })` за D8: останній матч → `defaultStringifySearch` → `localizeHref` → `appUrl`. Перевірка — `seo.test.ts` зелений; e2e з 2.2 на `og:url`/`og:locale` зелені, зокрема після клієнтської навігації; `yarn test:e2e document` зелений.

## 4. Повідомлення

- [x] 4.1 🤖 Червоний тест `src/lib/messages.test.ts` (D5):
  - ключі `en` і `uk` однакові;
  - жодного порожнього значення;
  - однакові `input`-параметри;
  - у кожного `count_*` для uk варіанти `one`, `few`, `many`, `other`, для en — `one`, `other`;
  - плюрал через `m.count_votes`: uk 1/3/5/21/1.5 → «1 голос», «3 голоси», «5 голосів», «21 голос», «1,5 голосу»; en 1/5 → «1 vote», «5 votes».

  Перевірка — тест червоний на відсутніх ключах `count_*`.
- [x] 4.2 🤖 Перенести 151 повідомлення з `next-filmoteka/src/messages/{en,uk}.json` у `messages/{en,uk}.json`:
  - змістовні ключі за таблицею префіксів D5;
  - три плюрали — варіантами з числом;
  - нові: `runtime_hours_minutes`, `runtime_minutes`, тексти заглушки.

  Разова звірка скриптом у scratchpad (не в репо): кожне старе en- і uk-значення є серед нових (плюрали — за формами). Таблицю «хеш → ключ» — в опис коміту. Перевірка — `messages.test.ts` зелений; звірка без пропусків; `yarn check` зелений.
- [x] 4.3 🤖 Заглушка `/` бере тексти з `m.*` замість літералів (заголовок, опис, підпис списку). Перевірка — `/uk` без JS показує українські тексти (e2e з 2.2); `yarn check` зелений.

## 5. Форматування і підписи TMDB

- [x] 5.1 🤖 Червоні тести `src/lib/format.test.ts` за сценаріями Locale-aware formatting (D6):
  - `formatDate('2026-07-15')` en/uk;
  - той самий результат при `process.env.TZ = 'America/Los_Angeles'` (окремий тест-файл з `vi.stubEnv` або запуск з `TZ`);
  - `formatYear`;
  - `formatDateTime` у `Europe/Kyiv` (`2024-05-01T23:30:00Z` → 2 травня);
  - `formatRuntime(157)` → «2h 37m» / «2 год 37 хв», `formatRuntime(45)` → «45m» / «45 хв»;
  - `formatMoney(63000000)` en → «$63,000,000»;
  - `formatNumber`, `formatScore(8.43)` → «8.4» / «8,4»;
  - кожна функція на `null` → `null`.

  Перевірка — тест червоний через відсутній модуль.
- [x] 5.2 🤖 `src/lib/format.ts` за D6, з кешем `Intl`-об'єктів. Перевірка — `format.test.ts` зелений, `yarn check` зелений.
- [x] 5.3 🤖 Тести і `src/lib/tmdbLabels.ts` (D7):
  - усі значення зі старого `useTmdbLabels` перекладені в uk (`Directing` → «Режисура», `finale` → «Фінал», `Trailer` → «Трейлер»);
  - невідоме (`Bloopers`) → як є обома мовами;
  - без `locale` береться `getLocale()`.

  Перевірка — `yarn vitest run src/lib/tmdbLabels.test.ts` зелений, `yarn check` зелений.

## 6. Перемикач мови (навчальний блок)

- [x] 6.1 🤖 Червоні тести перемикача:
  - хелпер `tests/unit/router.tsx` — `renderAtUrl(ui, url)` (D9);
  - `src/components/LocaleSwitcher.test.tsx` (RTL):
    - на `/?page=2` — посилання з текстом `UK`, `href="/uk?page=2"`, `hreflang="uk"`, `lang="uk"`, доступне ім'я «UK — Українська» (`getByRole('link', { name: 'UK — Українська' })`);
    - на `/uk?page=2` — `EN`, `href="/?page=2"`, «EN — English»;
    - на `/uk` — `href="/"`;
  - e2e у `i18n.spec.ts`: клік на `/?page=2` → `/uk?page=2` українською; без JS — те саме; клік на `/uk?page=2` → `/?page=2`.

  Перевірка — тести червоні через відсутній компонент.
- [x] 6.2 👤 `src/components/LocaleSwitcher.tsx` і його місце на заглушці `/` (design.md, D4; spec Language switcher).

  Перевірка — `LocaleSwitcher.test.tsx` і e2e перемикача зелені; `yarn check` зелений; у DevTools → Accessibility → Computed Name — «UK — Українська»; `node .claude/skills/tailwind-format/scripts/scan_classnames.mjs src` чистий.
  - **Підказка 1.** Це посилання, а не кнопка: воно веде на ту саму сторінку іншою мовою, і браузер має завантажити новий документ. `<Link>` роутера тут не підходить, бо він перехопить клік і ще й локалізує адресу поточною мовою. Щоб зібрати адресу, потрібні три речі: поточна внутрішня адреса з search params, друга мова з набору і функція Paraglide, що додає до адреси префікс потрібної мови. Видимий текст — код **цільової** мови. Доступне ім'я починається з нього, а назву мови бери з повідомлення цільовою мовою.
  - **Підказка 2.**
    - Поточна адреса — `useLocation()` з `@tanstack/react-router`, поле `href` (внутрішня адреса без префікса, з `?search`) ([useLocation](https://tanstack.com/router/latest/docs/framework/react/api/router/useLocationHook)).
    - Мови — `getLocale()` і `locales` з `@/paraglide/runtime`; адреса — `localizeHref(href, { locale })` ([i18n routing](https://paraglidejs.com/i18n-routing)).
    - Назва — `m.language_name({}, { locale: target })` з `@/paraglide/messages`.
    - Атрибути — `hreflang`, `lang`, `aria-label` ([WCAG 2.5.3 Label in Name](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name.html)).
    - Стилі — з D4.
  - **Підказка 3.**
    ```tsx
    import { useLocation } from '@tanstack/react-router';

    import { m } from '@/paraglide/messages';
    import { getLocale, localizeHref, locales } from '@/paraglide/runtime';

    export default function LocaleSwitcher() {
        const location = useLocation();
        const target = locales.find(locale => locale !== getLocale()) ?? 'en';
        const code = target.toUpperCase();

        return (
            <a
                href={ localizeHref(location.href, { locale: target }) }
                hrefLang={ target }
                lang={ target }
                aria-label={ `${ code } — ${ m.language_name({}, { locale: target }) }` }
                className="… з D4 …"
            >
                { code }
            </a>
        );
    }
    ```
- [ ] 6.3 🤖 Рев'ю 6.2: коментарі по суті, правки — за погодженням. Перевірка — користувач підтвердив, що рев'ю закрите.

## 7. Документація й деплой

- [x] 7.1 🤖 `CLAUDE.md` — розділ «Мова»:
  - мова лише з URL, `getLocale()` не на рівні модуля, server fn — мова входом;
  - `m.*`, `format.ts`, `tmdbLabels.ts`;
  - `yarn i18n:compile` і `src/paraglide` поза git;
  - як додати повідомлення.

  Master plan:
  - позначки 6.2 (решта), 6.3 (частина: `lang`), 9.1 з датою;
  - `og:url` у пункті 3 — ✅.

  Перевірка — `CLAUDE.md` і master plan описують фактичний стан; `yarn check` зелений.
- [x] 7.2 🤖 `scripts/check-deploy.ts`: `/uk` має `lang="uk"`; `/en` з `Sec-Fetch-Dest: document` → 307 на `/` (D10). Перевірка — `node scripts/check-deploy.ts http://localhost:3000` при запущеному `yarn dev` проходить нові перевірки.
- [ ] 7.3 🤖 Фінальна перевірка зміни: `yarn check`, `yarn build`, `yarn test:e2e` (зі зупиненим власним `yarn dev`), `yarn specs:check`. Після деплою — `node scripts/check-deploy.ts <preview-url>`. Перевірка — усі команди зелені, вивід додано до звіту apply.
