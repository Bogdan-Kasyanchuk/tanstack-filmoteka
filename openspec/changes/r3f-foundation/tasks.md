## 1. Залежності й інструменти

- [x] 1.1 🤖 Канвас: версія досі `1797858621-fc2f`, інакше перечитати `R3F` і журнал. На цій машині немає браузерів Playwright — `yarn playwright install chromium webkit`. Перевірка — у design.md актуальна версія; `yarn test:e2e smoke` зелений.
- [x] 1.2 🤖 Залежності за D8 (`three`, `@types/three`, fiber, drei, test-renderer; `react` і `react-dom` на `~19.3.1`), `optimizeDeps.include` у `vite.config.ts`. Перевірка — `yarn why three` показує одну версію, `yarn install` без попереджень про peer для `@react-three/*`, `yarn check` зелений.
- [x] 1.3 🤖 ESLint за D1 і D8: `no-restricted-imports` для `three` і `@react-three/*` поза файлами сцен (`import type` дозволений, `Scene.tsx` теж під забороною), `react/no-unknown-property` вимкнено у файлах сцен. Перевірка — тимчасовий `import { MathUtils } from 'three'` у `src/lib/cn.ts` і `Scene.tsx` дає помилку, у `HelloPosterScene.tsx` — ні; після прибирання `yarn lint` зелений.

## 2. Умови й режими — чисті функції

- [x] 2.1 🤖 `sceneSupport.ts` (D3) — спершу тест: кожна ознака окремо вимикає сцену; невідомі ознаки не вимикають; SwiftShader, llvmpipe і «Microsoft Basic Render Driver» — плоска версія; звичайна назва й «Apple GPU» — сцена. Перевірка — `yarn vitest run src/components/scene/sceneSupport` зелений.
- [x] 2.2 🤖 `frameloopFor.ts` (D4) — спершу тест на всі чотири рядки таблиці. Перевірка — `yarn vitest run src/components/scene/frameloopFor` зелений.
- [x] 2.3 🤖 `tmdbTextureUrl` у `src/lib/tmdbImage.ts` (D6) — спершу тест: ширина з набору свого типу, `?texture` в кінці; ширина не з набору — помилка типів. Перевірка — `yarn vitest run src/lib/tmdbImage` і `yarn typecheck` зелені.
- [x] 2.4 🤖 Опція `initial` у `useInView` (D2) — спершу тест: `initial: false` до відповіді спостерігача дає `false`, без опції — як раніше. Перевірка — `yarn vitest run src/lib/hooks/useInView src/components/home` зелений.

## 3. Обгортка й перша сцена

- [x] 3.1 🤖 `sceneContext.ts` і `Scene.tsx` (D1, D2, D5) — спершу RTL-тест із підробленою ледачою сценою: SSR-розмітка — лише плоска версія; сцена не монтується до завантаження сторінки, далеко від екрана й без підтримки; `onReady` ховає плоску версію; помилка сцени, відхилений `import()` і `onFail` повертають її; полотно `aria-hidden`. Перевірка — `yarn vitest run src/components/scene/Scene` зелений.
- [x] 3.2 🤖 `SceneCanvas.tsx` (D5, D7): значення полотна, `FirstFrame`, слухач втрати контексту. Перевірка — `yarn typecheck` і `yarn lint` зелені; поведінку перевіряють 4.2 і 4.3.
- [x] 3.3 🤖 Роут `src/routes/e2e-scene.tsx` (D9): дві сцени, плоска версія — `TmdbImage`; `HelloPosterScene.tsx` — заготовка: `SceneCanvas` із порожнім `HelloPoster`. Перевірка — `yarn dev`, `/e2e-scene`: видно плоский постер, у Network чанк three.js з'являється після завантаження сторінки.
- [x] 3.4 🤖 Червоний тест `HelloPosterScene.test.tsx` на `@react-three/test-renderer` (`useTexture` замокано): бокс 2 × 3 × 0.1; текстура — на передній грані; у сцені є `SpotLight`; після `advanceFrames` кут змінився й лишається в межах −16°…12°; рух не залежить від `clock.elapsedTime`; під reduced motion кут той самий. Перевірка — `yarn vitest run src/components/scene/HelloPosterScene` червоний саме через порожній `HelloPoster`, а не через помилку налаштування.
- [x] 3.5 🤖 `HelloPoster` у `HelloPosterScene.tsx`: постер із товщиною, світлом лампи й похитуванням (D9). Текстура — лише на передній грані (`attach="material-4"`, +z), адреса — `tmdbTextureUrl('poster', path, 342)`. Час накопичується з `delta` у ref, а не береться з `clock.elapsedTime` (D4); кут — `lerp(-16, 12, (1 - cos(2π · t / 7)) / 2)` у градусах; під reduced motion `useFrame` одразу виходить. У коментарі пояснити, чому саме ref і `delta`. Перевірка — тест 3.4 зелений; на `/e2e-scene` сцена змінює плоский постер без стрибка розміру, а після прокрутки вниз і назад рух іде з того самого місця; `yarn check` зелений.

## 4. Перевірка в браузері

- [x] 4.1 🤖 `tests/e2e/scene.spec.ts`, плоска версія (D10): без JavaScript; Chromium без підміни — SwiftShader, полотна й запитів коду 3D немає; економія трафіку; `/` і `/movies/550` не запитують three.js; Tab не потрапляє на полотно. Перевірка — `yarn test:e2e scene` зелений у трьох проєктах.
- [x] 4.2 🤖 Там само, сцена: WebKit як є, Chromium і mobile з підміненою назвою рендера. Полотно з'явилося, плоска версія невидима, розмір місця той самий; скриншот полотна не однотонний; нижня сцена не вантажиться до прокрутки; постер уже показаний у `<img>` — текстура все одно завантажилась. Перевірка — та сама команда зелена; якщо WebKit не малює, причину записано в design.md, Risks.
- [x] 4.3 🤖 Там само, відмови й рух: обірваний запит чанка, обірвана текстура, `WEBGL_lose_context` → плоска версія, решта сторінки жива; поза екраном кадри не йдуть (лічильник викликів `drawElements` через `addInitScript`); reduced motion — лічильник стоїть після першого кадру; консоль без помилок, крім відомого попередження про `Clock`. Перевірка — та сама команда зелена.

## 5. Завершення

- [x] 5.1 🤖 Вигляд `/e2e-scene` на 1440 і 390: заміна без блимання, кольори постера, край бокса без «драбинки». Перевірка — скриншоти до й після заміни; розбіжності виправлені або записані в design.md.
- [x] 5.2 🤖 Вага у справжній збірці: `yarn build`, розмір чанка three.js у gzip і хто його імпортує. Перевірка — ≤ 280 KB gzip, у чанках решти роутів three.js немає; числа записані в design.md, D7.
- [x] 5.3 🤖 Документація: `.claude/rules/scenes.md` (`paths`: `src/components/scene/**`, `**/*Scene.tsx`, `src/routes/e2e-scene.tsx`, `tests/e2e/scene.spec.ts`) — як додати сцену, пастка `elapsedTime`, `tmdbTextureUrl`, e2e з підміною рендера; рядок у таблиці `CLAUDE.md` і `e2e-scene` серед e2e-роутів; master plan — пункт 12 ✅ з датою, «Hello poster» — 🤖 за рішенням користувача, відмова від `<ClientOnly>`, вимір кадрів перенесено в 13. Перевірка — `grep -n "scenes.md" CLAUDE.md` знаходить рядок.
- [ ] 5.4 🤖 Формат і повна перевірка: сканери `tailwind-format` на змінених файлах, `yarn check`, `yarn test:e2e`, `yarn specs:check`. Перевірка — усе зелене.
  - ⏳ Лишився повний `yarn test:e2e` на Mac (рішення користувача 2026-12-21). На Windows решта зелена: `yarn check` частинами, сканери, `scene` — 43 пройшли, 2 пропущено; сім e2e падають і на чистому `HEAD` або через саму Windows — список у design.md, Risks. `yarn specs:check` показує 8 незлитих вимог — так і має бути до архіву.
  - На Mac спершу `yarn install` і `yarn playwright install chromium webkit`; свій `yarn dev` зупинити. Уперше піде сценарій «Keyboard» у WebKit (на Windows пропущений). Якщо WebKit на macOS не малює WebGL — записати в design.md, Risks (задача 4.2).
