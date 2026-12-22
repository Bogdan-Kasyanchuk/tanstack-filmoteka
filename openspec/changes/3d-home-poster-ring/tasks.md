## 1. Підготовка

- [x] 1.1 🤖 Канвас: версія досі `1797858621-fc2f`, інакше перечитати `R3F`, `Main`, `Mobile` і журнал. Перевірка — у design.md актуальна версія.
- [x] 1.2 🤖 `useRingDrag` → `src/lib/hooks/`, `ringDragStep` → `src/lib/` разом із тестами; виклик — `{ stepWidth, onMove, onDragChange }` (D7). Спершу тест: `onDragChange` — `true` після порогу, `false` на відпусканні, `pointercancel` і розмонтуванні. Перевірка — `yarn vitest run src/lib src/components/person` зелений, `yarn test:e2e person` без нових падінь.
- [x] 1.3 🤖 `useMediaQuery` у `src/lib/hooks/` (спершу тест), `useReducedMotion` — через нього. Перевірка — `yarn vitest run src/lib/hooks` зелений.
- [x] 1.4 🤖 `home/ringGeometry.ts`: числа обох розмірів, `cameraFov`, `ringStepWidth` (D2, D7) — спершу тест: площина `z = 0` має масштаб 1:1 за висот 324 і 504; крок ≈ 307 і ≈ 179 px. `ringPosition` і `slotDelta` — заготовки з типами. Перевірка — `yarn vitest run src/components/home/ringGeometry` зелений.

## 2. Геометрія кільця

- [x] 2.1 🤖 Червоні тести для 2.2: слот 0 — `(0, R)`, кут 0; чверть кола — `(R, 0)`; усі слоти на відстані R; `slotDelta` — 0 для переднього, 1 для наступного, −1 для попереднього, від −4 до 5 для десяти слотів, від'ємна й понад 20 `position`; для кожного слота `position + slotDelta` ставить наперед саме той фільм, який у слоті показує `ringSlots`. Перевірка — `yarn vitest run src/components/home/ringGeometry` червоний саме на заготовках.
- [x] 2.2 👤 `ringPosition(slot, count, radius)` і `slotDelta(slot, position, count)` у `ringGeometry.ts` (D2, D7). Перевірка — тести 2.1 зелені.

  Підказки:
  1. **Напрям.** Уяви кільце згори: слот — точка на колі, глядач дивиться з боку `+z`. Слот 0 — найближчий до нього. Для `slotDelta` спершу знайди слот, що зараз спереду, а тоді — найкоротший шлях від нього з урахуванням знака.
  2. **API.** `Math.sin` / `Math.cos` у радіанах; кут слота — частка повного кола. Якщо кут відлічувати від `+z`, то `x` — це синус, а `z` — косинус. Для від'ємних залишків — `mod` з `@/lib/mod`. Вікно — як у `ringSlots`: 4 позаду, 5 попереду.
  3. **Майже код.**

     ```ts
     const angle = (2 * Math.PI * slot) / count;
     // x = radius · sin(angle), z = radius · cos(angle)

     const back = Math.ceil(count / 2) - 1;          // 4 для десяти
     // mod(slot − position + back, count) − back
     ```

- [x] 2.3 🤖 Рев'ю 2.2: від'ємна `position`, менше за 10 фільмів, конвенції. Перевірка — користувач підтвердив, що зауважень не лишилося.

## 3. Сцена

- [x] 3.1 🤖 `PosterRingScene.tsx` без руху, прожектора й кліків: `SceneCanvas` з камерою за D2 і `resize={{ offsetSize: true }}`, 10 постерів із заокругленими кутами, рамка, текстури за D4, перетягування на `<div>` полотна (D7). Спершу тест на `@react-three/test-renderer`: 10 постерів на місцях `ringPosition`; фільми — з `ringSlots`; фільм без постера — темна площина; нова текстура, що вантажиться, не ховає решту. Перевірка — `yarn vitest run src/components/home/PosterRingScene` зелений.
- [x] 3.2 🤖 Тимчасово показати сцену на `/e2e-scene` (стан — локальний `position` і дві кнопки), щоб 3.4, 3.6 і 3.8 було видно в браузері. Перевірка — `yarn dev`, `/e2e-scene`: нерухоме кільце на тому самому місці, що й плоске.
- [x] 3.3 🤖 Червоні тести руху для 3.4: через 2 s кут — −36° · `position` (±0.5°); через 0.1 s він ще в дорозі; 30 і 120 кадрів/с дають той самий кут; `position` 20 → 21 крутить на 36°, а не назад; поки тягнуть, кут одразу дорівнює цілі; похитування ±5°, нахил +8°; під reduced motion — ціль за один кадр, без похитування. Перевірка — та сама команда червона саме через відсутній рух.
- [x] 3.4 👤 Рух у `useFrame` компонента `RingPosters` (D5). Перевірка — тести 3.3 зелені; на `/e2e-scene` кнопка плавно повертає кільце.

  Підказки:
  1. **Напрям.** React каже лише, де кільце *має* бути; де воно *зараз* — знає ref. Кожен кадр наближає друге до першого. Кадрів за секунду буває 30, 60 і 120, тож «на 10 % за кадр» не годиться: скільки пройти, вирішує `delta`.
  2. **API.** [`useFrame((state, delta) => …)`](https://r3f.docs.pmnd.rs/api/hooks), [`MathUtils.damp(x, y, lambda, dt)`](https://threejs.org/docs/#api/en/math/MathUtils.damp), `useScene().reducedMotion`. Дві вкладені `<group>`: зовнішня хитається, внутрішня крутиться. Під reduced motion кадр треба попросити: `invalidate` з `useThree` в ефекті. Похитування — від накопиченої `delta`, як у `HelloPoster`.
  3. **Майже код.**

     ```tsx
     const target = -STEP * (props.position + props.offset);

     useFrame((_state, delta) => {
         if (!ring.current || !sway.current) {
             return;
         }

         // тягнуть або reducedMotion → rotation.y = target
         // інакше → rotation.y = MathUtils.damp(rotation.y, target, 5, delta)
         // без reducedMotion: time.current += delta → sway.current.rotation.y
     });
     ```

- [x] 3.5 🤖 Червоний тест світла для 3.6: один `SpotLight` кольору `beam`, вище й правіше за кільце, перед ним; його `target` у дереві сцени й стоїть на місці переднього постера; світло не є нащадком групи, що крутиться. Перевірка — та сама команда червона на цьому тесті.
- [x] 3.6 👤 Прожектор у `RingPosters` (D6). Перевірка — тест 3.5 зелений; на `/e2e-scene` передній постер освітлений, бічні в тіні, а при повороті постер заїжджає в промінь.

  Підказки:
  1. **Напрям.** Прожектор — це місце, напрям і конус. Місце — над правим плечем глядача. Напрям задається не кутом, а точкою, в яку він світить. Якщо світло всередині групи, що крутиться, воно поїде разом із постерами.
  2. **API.** [`SpotLight`](https://threejs.org/docs/#api/en/lights/SpotLight): `position`, `angle` (половина конуса, радіани), `penumbra`, `intensity`, `decay`, `target`. `target` — окремий `Object3D`: поки його немає в сцені, його матриця не оновлюється. Готовий об'єкт у JSX — `<primitive object={ … } />`.
  3. **Майже код.**

     ```tsx
     const [ target ] = useState(() => new Object3D());

     <primitive object={ target } position={ [ 0, 0, radius ] } />
     <spotLight target={ target } position={ [ …праворуч, …вище, …ближче ] } angle={ 0.3 } penumbra={ 1 } intensity={ … } color={ BEAM } />
     ```

     Почни з великого `angle` та `intensity`, знайди пляму, а тоді звужуй.

- [x] 3.7 🤖 Червоні тести кліку для 3.8 (`fireEvent`): сусідній праворуч → `onMove(1)`, ліворуч → `onMove(-1)`; передній → `onOpen()`, без `onMove`; подія зупиняється (`stopPropagation`). Перевірка — та сама команда червона на цих тестах.
- [x] 3.8 👤 Клік по постеру в `RingPoster` (D7). Перевірка — тести 3.7 зелені; на `/e2e-scene` клік по бічному постеру виводить його наперед.

  Підказки:
  1. **Напрям.** Постер знає свій слот, кільце — `position`. Скільки кроків між ними, ти вже порахував у 2.2. І пам'ятай: промінь від курсора пробиває кільце наскрізь.
  2. **API.** [Події R3F](https://r3f.docs.pmnd.rs/api/events): `onClick` на `<mesh>`, тип `ThreeEvent<MouseEvent>`, `event.stopPropagation()`. Для курсора — drei `useCursor` з `onPointerOver` / `onPointerOut`.
  3. **Майже код.**

     ```tsx
     onClick={ event => {
         event.stopPropagation();
         // delta = slotDelta(slot, position, count)
         // 0 → onOpen(), інакше → onMove(delta)
     } }
     ```

- [x] 3.9 🤖 Рев'ю 3.4, 3.6, 3.8: рух лише через ref, вихід під reduced motion, жодного `clock.elapsedTime`, `target` у сцені, конвенції. Перевірка — користувач підтвердив, що зауважень не лишилося.
- [x] 3.10 🤖 Частота кадрів у `SceneCanvas` (D9): `PerformanceMonitor` лише при `frameloop === 'always'`, проп `watchFrameRate`, `HelloPosterScene` його вимикає; `inert` на неготовому полотні в `Scene` (спершу тест). Перевірка — `yarn vitest run src/components/scene` зелений; саму відмову перевіряє 5.3.

## 4. Hero

- [x] 4.1 🤖 Вказівник крізь текст (D7): `pointer-events-none` на контейнері й обгортках `HeroInfo`, `pointer-events-auto` на текстах, кнопках і керуванні, `md:w-fit` на h1. Перевірка — `yarn vitest run src/components/home` зелений; `yarn test:e2e home` без нових падінь: розкладка не змінилася.
- [x] 4.2 🤖 Утиліта `grain` в `app.css` і шар у `HomeHero` (D11). Перевірка — вигляд 1440 і 390 звірено з `Main` і `Mobile`; з reduced motion зерно стоїть.
- [x] 4.3 🤖 Червоні тести `HomeHero` для 4.4 з підробленою сценою (D12): сцена дістає `items` і `position`; «Next movie» збільшує `position`; `onMove(2)` → третій фільм, live-область `polite`; `onOpen()` → `/uk/movies/<id>` на українській сторінці; `onDragChange(true)` → 10 s без кроку, після `false` — крок через 5 s; без підтримки 3D — плоске кільце. Перевірка — `yarn vitest run src/components/home/HomeHero` червоний саме через відсутню сцену.
- [x] 4.4 👤 Сцена в `HomeHero` (D2, D8): `Scene` з `PosterRing` як плоскою версією і зв'язок зі станом hero. Перевірка — тести 4.3 зелені; на `/` кільце слухається кнопок, кліку й перетягування.

  Підказки:
  1. **Напрям.** Поточний фільм уже живе в `useHeroCarousel`, і другого стану не треба. Донизу йде `position`, нагору — прохання «зсунь на стільки» й «відкрий». Те саме `position` іде й у плоску версію. Єдине нове, що hero має знати про сцену, — чи тримають кільце зараз.
  2. **API.** [`lazy`](https://react.dev/reference/react/lazy) на рівні модуля, `<Scene fallback className>` — зразок у `src/routes/e2e-scene.tsx`; `useNavigate` з `@tanstack/react-router` (роут канонічний, мову додасть `rewrite`); `carousel.move`; ще одна умова в `canAutoplay`.
  3. **Майже код.**

     ```tsx
     const LazyPosterRingScene = lazy(() => import('./PosterRingScene'));

     const [ dragging, setDragging ] = useState(false);
     // canAutoplay: … && !dragging

     <Scene fallback={ <PosterRing … /> } className="…">
         <LazyPosterRingScene
             items={ props.items }
             position={ carousel.position }
             onMove={ carousel.move }
             onOpen={ () => { void navigate({ to: '/movies/$id', params: { id: … } }); } }
             onDragChange={ setDragging }
         />
     </Scene>
     ```

     `ringRef` лишається на старому блоці: від нього залежить автопрокрутка.

- [x] 4.5 🤖 Рев'ю 4.4; тимчасове кільце з `/e2e-scene` (3.2) прибрати. Перевірка — `git diff develop -- src/routes/e2e-scene.tsx` порожній, `yarn typecheck` і `yarn lint` зелені.

## 5. Перевірка в браузері

- [x] 5.1 🤖 Помічники WebGL зі `scene.spec.ts` → `tests/e2e/webgl.ts`; сторінка без сцени — `/movies` замість `/`. Перевірка — `yarn test:e2e scene` зелений у трьох проєктах.
- [x] 5.2 🤖 `tests/e2e/home-ring.spec.ts`, жести (spec «Hero ring in 3D», «Hero ring gestures»): заміна без зсуву hero; клік по сусідньому й передньому (en і uk); перетягування на крок, коротке, назад з першого; вертикальний жест на mobile; «More details» над кільцем; утримання кільця 10 s; reduced motion. Координати постерів — з `ringGeometry.ts`. Перевірка — `yarn test:e2e home-ring` зелений у трьох проєктах; пропуски для WebKit записані з причиною.
- [x] 5.3 🤖 Там само, частота кадрів (D9, D12): `page.clock` на паузі, кроки `fastForward(100)` → плоска версія на тому самому фільмі; кроки `fastForward(33)` протягом 5 s → сцена лишається; прихована вкладка → сцена лишається. Перевірка — та сама команда зелена.
- [x] 5.4 🤖 Наявні `home.spec.ts` і `scene.spec.ts` у трьох проєктах: WebKit тепер показує на головній сцену. Перевірка — `yarn test:e2e home scene` зелений.

## 6. Рішення й завершення

- [x] 6.1 🤖 Вигляд на 1440, 768 і 390 поруч із плоскою версією: місце й розмір постерів, край полотна нічого не обрізає, яскравість переднього, подвійне кільце під час заміни. Перевірка — скриншоти до й після заміни; розбіжності виправлені або записані в design.md.
- [x] 6.2 🤖 Вага: `yarn build`, чанки 3D у gzip. Перевірка — ≤ 280 KB разом зі спільним three.js, у чанку головної three.js немає; числа записані в design.md, «Бюджет».
- [x] 6.3 🤖 Стенд для телефона (D10): збірки вітки й `develop` на двох портах у локальній мережі, список, що дивитися й чим міряти LCP. Перевірка — обидві адреси відкриваються на телефоні користувача.
- [x] 6.4 👤 Порівняти на телефоні й вирішити: сцена чи CSS-кільце (D10). Перевірка — рішення, модель телефона й числа записані в design.md, D10.

  Підказки:
  1. **Напрям.** Спершу відчуття: прокрути сторінку, погортай кільце, увімкни енергозбереження. Потім числа.
  2. **Інструменти.** Android — `chrome://inspect` → Performance; iPhone — Safari на Mac → Develop → Timelines. LCP — медіана п'яти завантажень без кешу.
  3. **Критерій.** Таблиця D10. Якщо вагаєшся, лишай CSS: він дешевший.

- [x] 6.5 🤖 Виконати рішення. Сцена — поріг 25 підтверджено або змінено за замірами. CSS — кроки з D10 і `/opsx:update` для дельти `home-page`. Перевірка — `yarn test:e2e home home-ring scene` зелений, `openspec validate 3d-home-poster-ring --strict` без помилок.
- [x] 6.5а 🤖 Рішення — CSS-кільце з усіма жестами сцени (D10): `PosterRing` з кліком і перетягуванням, `HomeHero` без `Scene`, сцена на `/e2e-ring`, тести й дельта `home-page` під це. Перевірка — разом із 6.5.
- [x] 6.6 🤖 Документація: `page-home.md` (сцена, жести, `pointer-events`, зерно), `scenes.md` (частота кадрів, `offsetSize`, внутрішній `<Suspense>`, `stopPropagation`), `page-person.md` (нове місце `useRingDrag`), `useMediaQuery` серед хуків; master plan — пункт 13 ✅ з датою й рішенням. Перевірка — `grep -rn "person/useRingDrag\|зміні 13" .claude CLAUDE.md src` нічого не знаходить.
- [x] 6.7 🤖 Формат і повна перевірка: сканери `tailwind-format` на змінених файлах, `yarn check`, `yarn test:e2e`, `yarn specs:check`. Перевірка — усе зелене; незлиті вимоги у `specs:check` — лише з цієї зміни.
