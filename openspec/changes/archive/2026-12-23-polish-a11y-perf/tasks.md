Усі задачі — 🤖 (рішення користувача 2026-12-23). На кожну чисту функцію й компонент спершу червоний тест.

## 1. Опора для тестів

- [x] 1.1 🤖 Проєкт Playwright `warmup`, залежність для `chromium`, `webkit`, `mobile` (D10). Перевірка — на щойно запущеному dev-сервері `yarn test:e2e home.spec.ts --project=chromium --workers=4` зелений тричі поспіль.
- [x] 1.2 🤖 `yarn add -D @axe-core/playwright`; `tests/e2e/a11y.spec.ts` (D11): усі сторінки, en і uk, 404, порожній пошук, модалка епізоду. Перевірка — `yarn test:e2e a11y` падає рівно на `color-contrast` (`text-dim`) і `label-content-name-mismatch`.
- [x] 1.3 🤖 `tests/e2e/contrast.ts` і `contrast.spec.ts` (D11): біла картинка, 1440 і 390, сторінки з таблиці замірів. Перевірка — `yarn test:e2e contrast` падає на місцях із таблиці в design.md.

## 2. Контраст та імена

- [x] 2.1 🤖 `--color-dim: #868694`; лічильник натиснутого пункту `CountTabs` — `text-bg/65` (D1). Перевірка — у `yarn test:e2e a11y` немає `color-contrast`, лічильник натиснутого пункту має щонайменше 4.5.
- [x] 2.2 🤖 `EpisodeCard`: колір дати й затемнення від блока тексту (D2). Перевірка — `yarn test:e2e contrast` зелений для сезону на 1440 і 390, зокрема з дворядковою назвою.
- [x] 2.3 🤖 Hero деталей, сезону й людини, проп світлих крихт у `Breadcrumbs` (D2). Перевірка — `yarn test:e2e contrast` зелений для цих сторінок.
- [x] 2.4 🤖 `SimilarTitleCard`: жанри й градієнт (D2). Перевірка — `yarn test:e2e contrast` зелений повністю.
- [x] 2.5 🤖 `VideoPreview` без `aria-label`, `a11y_play_video` без параметра в обох мовах (D3). Тест: ім'я містить дію, назву й підпис. Перевірка — `yarn vitest run src/components/ui/VideoPreview src/lib/messages` і `yarn test:e2e a11y` зелені.

## 3. Перехід між сторінками

- [x] 3.1 🤖 «Skip to content» і `<main id="content">` (D5), ключ `a11y_skip_to_content` («Skip to content» / «Перейти до вмісту»). Тест у `tests/e2e/navigation.spec.ts`: сценарії «Skip to content» зі spec, зокрема без JS. Перевірка — `yarn test:e2e navigation` зелений.
- [x] 3.2 🤖 Чиста функція рішення за таблицею D4. Перевірка — `yarn vitest run src/components/shell` зелений, у тесті є кожен рядок таблиці.
- [x] 3.3 🤖 `RouteAnnouncer` у `RootDocument` (D4). Перевірка — у `yarn test:e2e navigation` зелені всі сценарії «Page change is announced», а `yarn test:e2e shell season search person` — без нових падінь.

## 4. Вага коду

- [x] 4.1 🤖 Граф чанків і їхня вага — окремий модуль із unit-тестом; `tests/e2e/budget.spec.ts` у проєкті `build`, один потік (D9). Перевірка — `yarn test:e2e budget --no-deps` падає на всіх трьох межах з числами 185.7 / 252.7 / 1059.2 KB (±1).
- [x] 4.2 🤖 Схеми входу й `validateSearch` — на `zod/mini`, заборона `zod` у цих файлах в ESLint (D7). Перевірка — `yarn check` зелений, спільний код у `budget.spec.ts` — до 180 KB.
- [x] 4.3 🤖 `catalogue.ts` і тест, що звіряє з ним теги three.js у файлах сцен (D6). Перевірка — `yarn vitest run src/components/scene` зелений; тест падає, якщо прибрати з каталогу `SpotLight`.
- [x] 4.4 🤖 `CanvasRoot` замість `<Canvas>` у `SceneCanvas` (D6), дозволені файли в ESLint. Тест на кожен пункт «Поведінка, яку треба зберегти». Перевірка — `yarn test:e2e scene ring-scene career-map lost-reel` і `yarn test:e2e budget --no-deps` зелені; якщо економія менша за 30 KB — діяти за Risks.
- [x] 4.5 🤖 `public/og.jpg` замість `og.png`, `src/lib/seo.ts` і тести (D8). Перевірка — `yarn vitest run src/lib/seo` і `yarn test:e2e document` зелені, файл до 200 KB, `grep -rn 'og\.png' src tests scripts` порожній.

## 5. Перевірка

- [x] 5.1 🤖 Повна регресія. Перевірка — `yarn check` і `yarn test:e2e` зелені; якщо щось падає лише під навантаженням, назвати й порівняти з `develop`.
- [x] 5.2 🤖 Lighthouse на продакшн-збірці з gzip-проксі: сторінки з таблиці замірів, mobile і desktop, медіана трьох. Перевірка — межі зі spec `performance-budget` виконано, числа «після» — у design.md.
- [x] 5.3 🤖 Знімки 1440 / 390 до й після: сезон, деталі, людина, схожі, 404. Перевірка — змінилися лише кольори тексту й затемнення з D1–D2; користувач підтвердив вигляд карток епізодів.
- [x] 5.4 🤖 Разом із користувачем (`yarn build`, `yarn preview --host`): карта кар'єри й 404 у справжньому Safari та на Samsung M33; перехід між сторінками й «Skip to content» з VoiceOver. Перевірка — результат кожного пункту в design.md.
- [x] 5.5 🤖 Netlify: якщо сайт відповідає 200 — `node scripts/check-deploy.ts https://tanstack-filmoteka.netlify.app` після злиття. Перевірка — скрипт зелений, або борг лишився в master plan із датою останньої спроби.

## 6. Документація

- [x] 6.1 🤖 README: можливості сайту, знімок екрана, стек, структура `src/`, env, тести й бюджети, деплой. Перевірка — кожна команда з README виконується.
- [x] 6.2 🤖 `CLAUDE.md` (нові e2e, `warmup`, `RouteAnnouncer`, `zod/mini`, `og.jpg`), `.claude/rules/scenes.md` (`CanvasRoot`, каталог, бюджет), `page-home.md` (холодний сервер), `page-season.md` (затемнення). Перевірка — `node .claude/skills/tailwind-format/scripts/scan_classnames.mjs src` і `scan_arrows` без нових зауважень, `git diff` показує всі файли.
- [x] 6.3 🤖 Master plan: пункт 19, рядок про нестабільні тести закрито, решта боргів — одним списком: `check-deploy`, гіроскоп, 3D на слабкому телефоні. Перевірка — `grep -n '⏳' openspec/handoffs/migration-master-plan.md` показує лише ці борги.
- [x] 6.4 🤖 Дошки канвасу — після того, як користувач підтвердив вигляд у 5.3 (design.md, «Дошки канвасу»). Перед записом перевірити версію (`1797955945-c21b`, інакше перечитати змінене) і прочитати `SKILL.md` канвасу; надсилати лише змінені файли (`publish_files`, `mode: patch`). Перевірка — у збережених заново дошках `grep -il '#6b6b78' *.html` порожній; `Season` і `MobileSeason` на знімках збігаються із сайтом на 1440 і 390; нова версія канвасу — у design.md.
