---
paths:
  - "src/components/scene/**"
  - "src/**/*Scene.tsx"
  - "src/routes/e2e-scene.tsx"
  - "tests/e2e/scene.spec.ts"
  - "src/routes/e2e-ring.tsx"
  - "tests/e2e/ring-scene.spec.ts"
  - "tests/e2e/webgl.ts"
  - "src/components/shell/LostReel*"
  - "src/components/shell/reelLayout*"
  - "tests/e2e/lost-reel.spec.ts"
---

# 3D-сцени

Зміни `r3f-foundation`, `3d-home-poster-ring`, `3d-person-constellation` і
`3d-404-lost-reel`, вимоги — spec `scene-3d`. Сцена — декор поверх плоскої
версії: усе, що вона каже чи дає зробити, є на сторінці й без неї.

- **Де сцени зараз:** `CareerMapScene` — карта кар'єри на сторінці людини
  (`page-person.md`); `LostReelScene` — постери, що падають на 404 (фізика,
  нижче); на тестових роутах — `HelloPosterScene` на `/e2e-scene`,
  `PosterRingScene` на `/e2e-ring` (на головній лишилось CSS-кільце:
  `3d-home-poster-ring`, D10).
- **Дві половини** (D1): `Scene` — DOM, без three.js (плоска версія, умови, межа
  помилок); `XScene.tsx` — окремий чанк із `SceneCanvas` і мешами. three.js і
  `@react-three/*` імпортують лише `*Scene.tsx` і файли полотна: `SceneCanvas.tsx`,
  `CanvasRoot.tsx`, `catalogue.ts`, `roundedPlane.ts` (площина постера із
  заокругленням) — решті забороняє ESLint (`import type` можна). `Scene.tsx` під забороною теж.
- **`CanvasRoot` замість `<Canvas>`** (`polish-a11y-perf`, D6): `<Canvas>` реєструє
  весь three.js, це +43 KB gzip на кожній сцені. Класи для тегів — у
  `catalogue.ts`: **новий тег (`<torusGeometry>`) — новий рядок там**, забутий
  ловить `catalogue.test.ts`. Клас, який рендерить сам drei чи rapier, тест не
  бачить — сцена тихо стане плоскою, і впаде лише `expectScene` в e2e.
  Контекстів сторінки в дереві fiber немає, крім `SceneContext`.
- **Додати сцену:**
  1. `XScene.tsx`: `<SceneCanvas camera={ … }>` з мешами; `dpr`, `flat` і
     `frameloop` уже задані. Меші — окремим експортом, щоб тестувати без WebGL;
  2. на сторінці — `const LazyXScene = lazy(createClientOnlyFn(() => import('./XScene')))` і
     `<Scene fallback={ <Плоска /> } className="розмір"><LazyXScene … /></Scene>`.

  `createClientOnlyFn` (`@tanstack/react-start`) вирізає сцену із серверної
  збірки. Без нього Netlify склеїв би three.js у функцію, і вона падала б на
  старті (`ERR_REQUIRE_ESM`) на кожній сторінці. Забутий ловить `yarn build`:
  `importProtection.server` у `vite.config.ts`.

  Коли вантажити, пауза й відмови — справа `Scene`, автор сцени їх не пише.
  Кнопки керування — на сторінці поруч, не на полотні (воно `aria-hidden`), і не
  у `fallback`: коли сцена готова, він схований.
- **Рух — від накопиченої `delta` у ref, не від `clock.elapsedTime`:** кожна зміна
  `frameloop` (пауза поза екраном) обнуляє годинник, і рух стрибнув би на
  початок. Зразок — `HelloPoster`. Під `useScene().reducedMotion` `useFrame`
  одразу виходить; кадр на дію користувача — `invalidate()`.
- **Рух до цілі — `MathUtils.damp(…, delta)`**, не `lerp` на частку за кадр: той
  залежить від частоти кадрів. Кути — в ref групи; під reduced motion зміну, якої
  меші не бачать, показує лише `invalidate()`. Зразок — `RingPosters`.
- **`<Scene still>`** — сцена, що рухається лише від дій користувача: `demand` замість
  `always`, у спокої кадрів немає, частоту не міряємо. Зміну пропсів fiber малює
  сам, `OrbitControls` просить кадри сам, а матриці й усе повз React —
  `invalidate()`.
- **Сцена, що сама спиняється** (`LostReel`): під час руху — `always`, тож частоту
  міряємо, а в спокої сторінка ставить `still`. Про спокій каже сцена
  (`onRest`); дотик скидає його й кличе `invalidate()`. Стан — у компоненті, що
  зникає разом зі `<Scene>`: інакше нова сцена почала б «у спокої».
- **Сцена, весь зміст якої — рух,** під reduced motion не монтується: сторінка
  рендерить плоску версію без `<Scene>` (`LostReel`).
- **Фізика — `@react-three/rapier`**, лише в `LostReelScene` (823 KB gzip). Імпорт
  тільки звідти: `@dimforge/rapier3d-compat` у корені `node_modules` може бути
  іншої версії.
  - `paused`, доки полотно не з'явилося: під `demand` фізика вже рухала б тіла;
  - тіло, що котиться, довго не засинає, і спокою немає — `lockRotations`;
  - предмет у руці — швидкість до вказівника в `useBeforePhysicsStep`, а не
    місце: він далі стикається, а кидок виходить сам;
  - прокрутка пальцем повз предмет — непасивний `touchstart` на полотні,
    `preventDefault()` лише коли `pointerdown` щось узяв;
  - тести — справжній rapier на `@react-three/test-renderer`, кадри по одному:
    `advanceFrames(n)` проганяє підписників по черзі.
- **Багато однакових мешів** — один `<instancedMesh>` (`StarLayer`): матриці в
  `useLayoutEffect`, далі `instanceMatrix.needsUpdate` і `computeBoundingSphere()` —
  без неї промінь не влучає в нові місця. `key={ кількість }`: її меш дістає лише
  під час створення.
- **`Html` з drei** — окремий корінь React: контекстів сторінки (роутера) там
  немає, дії — пропсами. Завжди з `portal` (зразок — `MapHtml`), інакше корінь
  перестворюється після монтування і вміст губиться. `zIndexRange` задавати своїм,
  на місці сцени — `isolate`. `pointerEvents` діє лише з `transform` — інакше клас.
- **`OrbitControls` і прокрутка** — `touch-pan-y! touch-pinch-zoom!` на полотні: він
  ставить `touch-action: none` просто в `style`.
- **Частота кадрів:** `SceneCanvas` сам повертає плоску версію, якщо пристрій
  ~3 с малює повільніше за 25 кадрів/с. `watchFrameRate={ false }` — лише для
  опори e2e.
- **Текстура, що з'являється згодом,** — у власному `<Suspense>` меша: інакше
  вона сховала б усю сцену.
- **Кліки** — `onClick` на групі, з `event.stopPropagation()`: промінь дістає всі
  меші на своєму шляху. Перетягування — події DOM на `<div>` полотна
  (`SceneCanvas` передає їх): `pointercancel` до мешів не доходить.
- **Розмір полотна** — `offsetWidth` / `offsetHeight`, тож `scale-*` навколо нього не
  заважає. `resizeDelay` — для сцени, яку зміна розміру починає спочатку (`LostReel`).
- **`SpotLight`** світить у свій `target`, і той мусить бути в сцені
  (`<primitive object>`). `decay={ 0 }` — яскравість не залежить від відстані.
- **Кольори теми** для three.js — `sceneColors.ts`.
- **Текстури TMDB — `tmdbTextureUrl(kind, path, width)`**, не `tmdbSrc`: з тією
  самою адресою, що в `<img>`, Chromium бере з кешу відповідь без CORS і
  відмовляє.
- **Розмір** плоскої версії й мешів має збігатися: у `HelloPosterScene` постер —
  80% місця (`POSTER_SHARE`), решта — запас, щоб повернутий бокс не обрізало.
- **Бюджет** (gzip, понад код сторінки): карта кар'єри ≤ 225 KB (зараз 211), 404 з
  фізикою ≤ 1040 (1018). Стереже `tests/e2e/budget.spec.ts`.
- **Тести:** чисті функції — Vitest; меші — `@react-three/test-renderer` із
  замоканим `useTexture`; `Scene` — RTL з підробленою сценою. e2e: Chromium у
  Playwright малює WebGL процесором, тож сам показує плоску версію; для сцени —
  `pretendRealGpu(page)` (підміняє назву рендера), картинки — `servePosters(page)`
  (усе — `tests/e2e/webgl.ts`). Процесорний рендер паралельних тестів дає ~10
  кадрів/с, і сцену справедливо знімає перевірка частоти: сцену, що триває довше
  секунди, тестувати з reduced motion або зі зупиненим `page.clock`.
  Чекати на стан (`expectScene`), а не на час.
- Попередження «THREE.Clock: This module has been deprecated» — від fiber 9,
  нешкідливе.
