---
paths:
  - "src/components/scene/**"
  - "src/**/*Scene.tsx"
  - "src/routes/e2e-scene.tsx"
  - "tests/e2e/scene.spec.ts"
---

# 3D-сцени

Зміна `r3f-foundation`, вимоги — spec `scene-3d`. Сцена — декор поверх плоскої
версії: усе, що вона каже чи дає зробити, є на сторінці й без неї.

- **Дві половини** (D1): `Scene` — DOM, без three.js (плоска версія, умови, межа
  помилок); `XScene.tsx` — окремий чанк із `SceneCanvas` і мешами. three.js і
  `@react-three/*` імпортують лише `*Scene.tsx` і `SceneCanvas.tsx` — решті
  забороняє ESLint (`import type` можна). `Scene.tsx` під забороною теж.
- **Додати сцену:**
  1. `XScene.tsx`: `<SceneCanvas camera={ … }>` з мешами; `dpr`, `flat` і
     `frameloop` уже задані. Меші — окремим експортом, щоб тестувати без WebGL;
  2. на сторінці — `const LazyXScene = lazy(() => import('./XScene'))` і
     `<Scene fallback={ <Плоска /> } className="розмір"><LazyXScene … /></Scene>`.

  Коли вантажити, пауза й відмови — справа `Scene`, автор сцени їх не пише.
  Кнопки керування — на сторінці поруч, не на полотні (воно `aria-hidden`), і не
  у `fallback`: коли сцена готова, він схований.
- **Рух — від накопиченої `delta` у ref, не від `clock.elapsedTime`:** кожна зміна
  `frameloop` (пауза поза екраном) обнуляє годинник, і рух стрибнув би на
  початок. Зразок — `HelloPoster`. Під `useScene().reducedMotion` `useFrame`
  одразу виходить; кадр на дію користувача — `invalidate()`.
- **Текстури TMDB — `tmdbTextureUrl(kind, path, width)`**, не `tmdbSrc`: з тією
  самою адресою, що в `<img>`, Chromium бере з кешу відповідь без CORS і
  відмовляє.
- **Розмір** плоскої версії й мешів має збігатися: у `HelloPosterScene` постер —
  80% місця (`POSTER_SHARE`), решта — запас, щоб повернутий бокс не обрізало.
- **Бюджет:** чанк 3D ≤ 280 KB gzip (зараз 235).
- **Тести:** чисті функції — Vitest; меші — `@react-three/test-renderer` із
  замоканим `useTexture`; `Scene` — RTL з підробленою сценою. e2e: Chromium у
  Playwright малює WebGL процесором, тож сам показує плоску версію; для сцени —
  `pretendRealGpu(page)` (підміняє назву рендера), картинки — `servePosters(page)`.
  Чекати на стан (`expectScene`), а не на час.
- Попередження «THREE.Clock: This module has been deprecated» — від fiber 9,
  нешкідливе.
