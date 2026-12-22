## Context

Мотивація — proposal.md, «Why»; вимоги — `specs/scene-3d`.

**Канвас «Filmoteka Redesign» `1797858621-fc2f`** (звірено 2026-12-21: `R3F`, журнал; та сама версія, що в `poster-tilt`). Кільце Home — P1, карта кар'єри — P2, 404 — P3. Reduced motion на Home: «no autoplay, arrows only», тобто сцена показана, але сама не рухається. Плоскі списки лишаються для «devices without WebGL».

Що вже є в коді:

- `useReducedMotion`, `useInView`, `useDocumentVisible` — `src/lib/hooks/`. `useInView` до першої відповіді спостерігача каже `true`.
- `PosterRing` з пропсами `items`, `position` — майбутня плоска версія сцени 13.
- React Compiler увімкнено і в збірці, і у Vitest.
- `CatchBoundary` з `@tanstack/react-router` — готова межа помилок.
- e2e-роути `e2e-titled`, `e2e-missing` — зразок для опорної сторінки.

**Заміряно під час планування** (Windows 11, 2026-12-21):

| Що | Результат |
|---|---|
| Canvas + `useFrame` + `TextureLoader`, esbuild minify | 949 KB, 254 KB gzip; з drei `useTexture` і ще двома помічниками — 257 KB |
| Playwright Chromium 159 headless | WebGL 2 є, рендер — SwiftShader; `failIfMajorPerformanceCaveat` його **не** відсіює |
| Те саме з `--disable-gpu --disable-software-rasterizer` | WebGL 2 немає |
| Playwright WebKit 27.2 (Windows) | контекст WebGL 2 є, назва — «Apple GPU» |
| Постер w342: спершу `<img>`, потім та сама адреса з `crossOrigin` | Chromium — **помилка**, WebKit — гаразд; з `?texture` гаразд в обох |
| `@react-three/test-renderer` 9.1.1 у Vitest 5 + jsdom | працює: `advanceFrames` крутить `useFrame` без WebGL |

Замір ваги й тест-рендерера робився в окремій папці, не в проєкті: у збірці Vite число буде трохи інше (задача 5.2).

## Goals / Non-Goals

**Goals:**
- сцена нової сторінки — один файл `XScene.tsx` і один `<Scene fallback={…}>`; завантаження, пауза й відмови автор сцени не пише;
- три правила завантаження й режиму кадрів — чисті функції з тестами;
- e2e перевіряє справжній WebGL, а продуктовий код не має тестових перемикачів.

**Non-Goals:**
- вимір частоти кадрів під час роботи (drei `PerformanceMonitor`): на одному постері порогів не підібрати. Вирішує зміна 13 на своїй сцені й справжньому телефоні;
- відновлення сцени після втрати контексту;
- жести, `OrbitControls`, фізика — у змінах 13, 15, 18;
- WebGPU, спільне полотно на кілька сцен;
- зменшення чанка власним каталогом `extend` замість `<Canvas>` — кандидат для зміни 19, якщо не вкладемося в бюджет.

## Decisions

### D1. Дві половини: `Scene` без three.js і `SceneCanvas` з ним

```
сторінка      <Scene fallback={<PosterRing …/>}><LazyRingScene …/></Scene>
  │             LazyRingScene = lazy(() => import('./RingScene'))
  ├ Scene            DOM-половина: плоска версія, умови, межа помилок, контекст
  └ RingScene.tsx    3D-половина (окремий чанк)
      └ SceneCanvas    <Canvas> з нашими значеннями, перший кадр, втрата контексту
          └ меші сцени
```

`src/components/scene/`:

| Файл | Роль | three.js |
|---|---|---|
| `Scene.tsx` | обгортка для сторінок | ні |
| `sceneContext.ts` | `useScene()` → `{ frameloop, reducedMotion, onReady, onFail }` | ні |
| `sceneSupport.ts` | визначення пристрою (D3) | ні |
| `frameloopFor.ts` | режим кадрів (D4) | ні |
| `SceneCanvas.tsx` | обгортка `<Canvas>` | так |
| `HelloPosterScene.tsx` | перша сцена | так |

**Назва файлу — межа бандла.** three.js і `@react-three/*` імпортують лише `*Scene.tsx`, `SceneCanvas.tsx` і їхні тести; решті забороняє `no-restricted-imports` (`import type` дозволений). `Scene.tsx` під маску `*Scene.tsx` теж підпадає, тому йому заборону повернуто окремо. Без правила досить одного `import { MathUtils } from 'three'` у хуку, щоб three.js опинився на кожній сторінці.

**Альтернатива — `<Scene load={() => import(…)}>`:** ховає `lazy`, але губить типи пропсів сцени. Не беремо.

### D2. Коли вантажити

Дитину `<Scene>` рендерить, коли правдиві всі три умови, і далі тримає змонтованою:

1. сторінка завантажена (`document.readyState === 'complete'`): 254 KB не змагаються з LCP-картинкою. При клієнтському переході це правда одразу;
2. місце сцени на екрані або ближче 200px до нього;
3. `sceneSupport` відповів `ok`.

Для умови 2 `useInView` дістає опцію `initial` (за замовчуванням `true`, як зараз): тут потрібен `false`, інакше далека сцена почала б вантажитися ще до відповіді спостерігача.

**Без `<ClientOnly>`, хоча master plan його називає.** Умови 1 і 3 читаються через `useSyncExternalStore` із серверним знімком «ні», тож сервер і гідратація завжди бачать плоску версію. `<ClientOnly>` поверх цього нічого не додає. Це той самий прийом, що в `useReducedMotion`.

### D3. Визначення пристрою

`classifyDevice(signals)` — чиста функція, `readSignals()` — збір з браузера, результат кешується до перезавантаження.

| Ознака | Звідки | Плоска версія, коли |
|---|---|---|
| WebGL 2 | пробний `getContext('webgl2', { failIfMajorPerformanceCaveat: true })` | `null` |
| назва рендера | `WEBGL_debug_renderer_info`, інакше `RENDERER` | `swiftshader`, `llvmpipe`, `softpipe`, `software`, `basic render` |
| пам'ять | `navigator.deviceMemory` (лише Chromium) | ≤ 2 |
| економія трафіку | `navigator.connection.saveData` (лише Chromium) | `true` |

Пробний контекст одразу звільняється через `WEBGL_lose_context`: кількість контекстів на сторінку обмежена.

Перевірки назви не досить замінити прапорцем `failIfMajorPerformanceCaveat` — за заміром він пропускає SwiftShader. Списку «слабких» моделей відеокарт не ведемо: він застаріває, а Safari назву приховує. Слабку, але справжню відеокарту це не впізнає (див. Risks).

### D4. Режим кадрів

`frameloopFor({ ready, visible, reducedMotion })`; `visible` — місце на екрані й вкладка видима:

| Стан | `frameloop` | Чому |
|---|---|---|
| ще немає першого кадру | `demand` | кадр готується заздалегідь, доки місце ще за 200px |
| не видно | `never` | |
| reduced motion | `demand` | кадр лише на зміну стану або `invalidate()` |
| решта | `always` | |

**Пастка, яку має знати автор сцени.** Кожна зміна `frameloop` обнуляє `clock.elapsedTime`. Рух, порахований від `elapsedTime`, після прокрутки стрибне на початок. Тому сцени накопичують `delta` у ref. Те саме обнулення корисне: перша `delta` після паузи — звичайна, а не «скільки вкладка була прихована».

### D5. Перший кадр, заміна й відмови

- **Готовність.** Меші сцени й маленький `FirstFrame` стоять в одному `<Suspense fallback={null}>` усередині `SceneCanvas`. `FirstFrame` монтується лише з усіма текстурами, просить кадр (`invalidate`), а після нього кличе `onReady`. Ефект може повторитися вже після першого кадру, тож скасований виклик замовляється знову — інакше сцена назавжди лишилася б невидимою.
- **Заміна.** Полотно лежить `absolute inset-0` над плоскою версією з `opacity-0`; після `onReady` плавно з'являється (стандартні 0.25 s), а плоска версія дістає `invisible`. Її не розмонтовуємо: після відмови вона повертається одразу, без нових запитів.
- **Відмови.** `CatchBoundary` навколо ледачої сцени ловить і незавантажений чанк, і помилку текстури, і відмову `WebGLRenderer`: `<Canvas>` прокидає помилки назовні. Втрату контексту — слухач `webglcontextlost` на полотні. Усе веде в `onFail`: сцена розмонтовується, плоска версія видима. Слухач знімається до розмонтування, бо fiber тоді сам викликає `forceContextLoss()`.
- **Проп `fallback` самого `<Canvas>` не годиться:** fiber кладе його всередину `<canvas>`, а якщо контекст не створився — кидає помилку.
- **Доступність.** Обгортка полотна — `aria-hidden`; керування сценою — звичайні кнопки сторінки поруч (як `HeroControls`).

### D6. Адреса текстури — `tmdbTextureUrl(kind, path, width)`

У `src/lib/tmdbImage.ts`: адреса з набору ширин свого типу з доданим `?texture`.

CDN TMDB додає `Access-Control-Allow-Origin: *` лише на запит із заголовком `Origin` і не ставить `Vary: Origin`. `<img>` плоскої версії запитує без `Origin`, відповідь лягає в кеш на рік, а запит текстури тієї самої адреси дістає її з кешу без дозволу, і Chromium відмовляє. Окремий параметр дає текстурі свій запис у кеші. Ціна — той самий постер вантажиться двічі (≈ 50 KB на w342).

**Альтернатива — `crossorigin` на `<img>` плоскої версії:** один запит на двох, але правило довелося б пам'ятати для кожної картинки сайту з тією самою адресою: картка в ряду нижче зіпсувала б кеш так само.

### D7. Значення `SceneCanvas` і бюджет

| | Значення |
|---|---|
| `dpr` | `[1, 1.5]` |
| `flat` | так: без tone mapping, щоб постер мав ті самі кольори, що в розмітці |
| тіні | вимкнені; сцена вмикає сама |
| фон | прозорий |
| текстури Hello poster | 1 × w342 |
| чанк 3D | ≤ 280 KB gzip |
| інші сторінки | +0 KB three.js; `Scene.tsx` потрапляє лише на сторінки зі сценою |

Решту пропсів `<Canvas>` (`camera`, `shadows`) сцена передає сама.

**Виміряно у збірці (2026-12-21, задача 5.2):** `HelloPosterScene-*.js` — 900 KB, 235 KB gzip, з `useTexture` і drei. Імпортує його лише `e2e-scene`, динамічно; в решті чанків three.js немає. `Scene.tsx` лежить у чанку `e2e-scene` (2 KB gzip).

### D8. Залежності

- `three` і `@types/three` — `~0.187.0`: у three.js немає semver, кожен minor може ламати. 0.187 — та сама версія, що в плейграунді користувача й приклади звідти працюють без змін. 0.188 зовсім свіжа, нам з неї нічого не треба.
- `@react-three/fiber` `^9.8.2`, `@react-three/drei` `^10.7.9`. Десята fiber ще в beta.
- `react`, `react-dom` — з `^19.3.1` на `~19.3.1`: peer fiber — `<19.4`.
- Одна копія three: `resolutions` → `stats-gl/three` — `~0.187.0` (drei тягне `stats-gl`, а той — власну 0.170). `tunnel-rat` з drei губить peer `react` — `packageExtensions` у `.yarnrc.yml`.
- `vite.config.ts` → `optimizeDeps.include` для трьох пакетів: інакше dev-сервер знаходить їх на першому відкритті сцени й перезавантажує сторінку посеред e2e.
- ESLint `react/no-unknown-property` вимкнено для файлів сцен: `args`, `position`, `intensity` — пропси three.js, а не DOM.

### D9. Hello poster і роут `/e2e-scene`

Сцена: бокс 2 × 3 × 0.1, на передній грані постер, решта граней — `panel`; тепле `SpotLight` праворуч згори («Projector light»); похитування `rotateY` між −16° і 12° з періодом 7 s, як `animate-tilt` на сторінках деталей. Плоска версія — `TmdbImage` того самого постера.

Роут бере постер з `mediaDetailsQueryOptions` фільму 550. Дві сцени на сторінці: угорі й далеко під першим екраном — для сценаріїв завантаження й паузи. У меню й посиланнях роуту немає; сайт закритий від індексації.

### D10. Тести

- **Vitest:** `classifyDevice`, `frameloopFor`, `tmdbTextureUrl` — чисті; `Scene` — RTL з підробленою ледачою сценою, що сама кличе `onReady` / `onFail` / кидає помилку; `HelloPosterScene` — `@react-three/test-renderer` з мокованим `useTexture` (у jsdom картинки не вантажаться).
- **Playwright, WebKit:** справжній шлях — полотно, перший кадр, плоска версія зникла.
- **Playwright, Chromium і mobile:** рендер — SwiftShader, тож без втручання сайт показує плоску версію. Це і є тест вимоги «Software rendering». Для решти сценаріїв `addInitScript` підміняє назву рендера, яку повертає `getParameter`; самі кадри малює SwiftShader. Перемикача в коді сайту немає.
- **Текстура** — `page.route` на `image.tmdb.org` з локальним файлом і CORS-заголовком: тест не залежить від мережі.
- **Полотно не порожнє** — скриншот місця сцени, а не `readPixels`: буфер WebGL після кадру очищається.

## Відхилення від плану й дошок

1. Без `<ClientOnly>` — D2.
2. Hello poster немає на дошках: це пробна сцена для перевірки обгортки, на сторінки сайту не потрапляє.

## Що тут вчити

- **`lazy` + `<Suspense>`** — як бандлер ріже чанк по `import()`: [React, lazy](https://react.dev/reference/react/lazy). Дивитися: `HelloPosterScene` на вкладці Network.
- **`useSyncExternalStore` і серверний знімок** — чому тут не потрібні `<ClientOnly>` і `useEffect`: [React](https://react.dev/reference/react/useSyncExternalStore). Дивитися: `Scene.tsx`, `useReducedMotion.ts`.
- **Canvas і режими кадрів** — [R3F, Canvas](https://r3f.docs.pmnd.rs/api/canvas), [Scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance). Дивитися: `frameloopFor.ts`.
- **`useFrame` і `delta`** — чому рух пишуть у ref, а не в стан, і чому не від `elapsedTime` (D4): [R3F, Hooks](https://r3f.docs.pmnd.rs/api/hooks), [Pitfalls](https://r3f.docs.pmnd.rs/advanced/pitfalls).
- **CORS для текстур** — чому `<img>` можна показати, а в WebGL не можна: [MDN, Cross-domain textures](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/Tutorial/Using_textures_in_WebGL#cross-domain_textures). Дивитися: `tmdbTextureUrl`.
- **Кольори** — sRGB-текстури й tone mapping: [three.js, Color management](https://threejs.org/manual/#en/color-management). Дивитися: `flat` у `SceneCanvas`.

## Risks / Trade-offs

- [Слабка, але справжня відеокарта проходить D3 і гальмує] → пауза поза екраном і `dpr` 1.5 зменшують шкоду; вимір кадрів вирішує зміна 13 на телефоні.
- [Консоль: «Clock: This module has been deprecated»] → fiber 9.8 створює `THREE.Clock`, застарілий з r183. Попередження одне й нешкідливе; e2e ігнорує лише його текст. Відкочувати three нижче r183 заради цього не варто.
- [WebKit у Playwright — не Safari] → сцену малює і на Windows (задача 4.2), і на macOS (задача 5.4, 2026-12-22). Якщо в CI WebGL там не буде, WebKit лишиться на сценаріях плоскої версії, і це буде записано тут.
- [WebKit на Windows малює сцену (задача 4.2), але посилань з Tab не фокусує] → сценарій «Keyboard» там пропущено; його перевіряють Chromium, mobile і WebKit на macOS.
- [На Windows сім e2e падають і без цієї зміни] → звірено на чистому `HEAD`: WebKit — `home:215` (4 з 10), `poster-tilt:64`, `:79`, `search:591`, `shell:153`; mobile — `person:447`; `secrets` не знаходить `yarn` через `execFileSync` (витік ключа перевірено вручну — немає). На macOS падінь немає (2026-12-22).
- [Підміна назви рендера в e2e обходить частину D3] → сама функція покрита юніт-тестами, а Chromium без підміни перевіряє справжнє читання.
- [SwiftShader повільний, e2e може моргати] → маленьке полотно, один постер; перевірки чекають на стан, а не на час.
- [`deviceMemory` ≤ 2 і Safari] → Safari ознаки не має, і старі iPhone отримають сцену. Прийнято.
- [Деплой не перевірити: Netlify був недоступний 2026-12-18] → поведінка сцени перевіряється на локальній збірці (5.2), телефон — разом зі зміною 13.

## Migration Plan

Звичайний реліз: сторінки сайту не змінюються. Відкат — revert.
