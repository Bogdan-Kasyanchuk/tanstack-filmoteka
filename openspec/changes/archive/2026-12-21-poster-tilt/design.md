## Context

Мотивація — proposal.md, «Why»; вимоги — `specs/ui-kit`, «Hero poster tilt».

**Канвас «Filmoteka Redesign» `1797858621-fc2f`** (звірено 2026-12-21: `R3F`, `Detail`, `MobileDetail`, журнал). «Depth poster» на `R3F` позначено CSS: «keeps its thickness, sway and light sweep, and tilts toward the cursor»; «Phones: tilt by gyroscope. Reduced motion: the poster stands still». Журнал: «як зараз + нахил за курсором, на телефоні — за гіроскопом. Без бекдропа на площині й без відображення». Keyframes `tilt` на `Detail` і `MobileDetail` — ті самі, що в `app.css`: `rotateY(-16deg) rotateX(6deg)` ↔ `rotateY(12deg) rotateX(-3deg)`, 7 s.

Зараз у коді:

- `HeroPoster` (`src/components/details/`) — один на чотири сторінки: `DetailsHero` (фільм, серіал), `SeasonHero`, `PersonHero` (`kind="profile"`). Обгортка з `perspective-hero` → блок `animate-tilt transform-3d` → задня пластина, картинка, `poster-glint`.
- `animate-tilt` і keyframes `tilt` більше ніде не вживаються.
- Reduced motion гасить `animation` і `transition` одним правилом у `@layer base`.
- Готові хуки: `useReducedMotion`, `useInView`. Зразок прямого запису CSS-змінної в DOM без рендеру — `useFitLines`.
- e2e шукають постер за `.animate-tilt` (details, season, person) — клас лишається.

**Рішення користувача 2026-12-21:** на iPhone дозвіл просить дотик до постера, без кнопки й підказки; курсор діє в усьому hero; усі задачі 🤖.

## Goals / Non-Goals

**Goals:**
- похитування лишається чистою CSS-анімацією на композиторі: без JS вона є, у спокої JS нічого не робить;
- жодного рендеру React і жодного `requestAnimationFrame`-циклу під час руху;
- кути — чисті функції з тестами.

**Non-Goals:**
- спільний «tilt» для карток: у них свій hover (`poster-lit`);
- рух відблиску, бекдропа, зміна розмірів чи тіні постера;
- налаштування «вимкнути датчик» на сайті.

## Decisions

### D1. Два шари, вага похитування `--sway` і FLIP

```
обгортка   perspective-hero                --sway: 0 на час нахилу (inline, з хука)
└ animate-tilt   keyframes: rotateY(calc(-16deg * var(--sway, 1))) …
  └ poster-follow   transform: rotateY(var(--tilt-y, 0deg)) rotateX(var(--tilt-x, 0deg)); transition: transform
    └ пластина, картинка, відблиск (як зараз)
```

`--sway` — вага похитування: 1 — як зараз, 0 — зовнішній шар стоїть рівно, і видно лише нахил. Фаза анімації при цьому не губиться. Перемикається миттєво, а плавність дає прийом FLIP у хуку: він читає сумарну позу обох шарів, перемикає `--sway` і ставить шарові нахилу трансформацію, з якою постер стоїть там, де стояв (`S′⁻¹ · поза`); далі перехід `transform` (`var(--default-transition-duration)`, `ease-out`) веде його до цілі. FLIP — лише на вході й виході; під час руху курсора міняються тільки кути.

**Змінено на apply (рішення користувача 2026-12-21).** Спершу `--sway` мала плавно переходити сама — через `@property` і `transition: --sway` на обгортці. Chromium і WebKit так працюють, а Firefox (159) під час переходу бере в keyframes уже кінцеве значення: похитування падало в 0 за один кадр, стрибок до 16°. Не допомогли ні проміжний шар, ні перехід на самому анімованому елементі, ні похідна змінна. FLIP перевірено в трьох рушіях.

Відкинуто:
- *Замінити `animation` на `transform` під час наведення* — перехід не стартує від значення анімації, постер стрибає.
- *Анімувати зареєстровані кути замість `transform`* — вічна анімація переїхала б з композитора в головний потік на найважчих сторінках.
- *Цикл `requestAnimationFrame` з власним згладжуванням* — те саме робить CSS-перехід, який браузер перенацілює на кожній події.

### D2. Кути — `posterTilt.ts`

Напрям — `{ x, y }` від −1 до 1: `x` праворуч, `y` донизу. Однаковий для курсора й датчика. `MAX_TILT` — 16° навколо вертикалі, 6° навколо горизонталі (крайні кути дошки). CSS: `--tilt-y = x · 16deg`, `--tilt-x = −y · 6deg`.

- `tiltFromPointer(pointer, rect)` — відстань курсора від центра постера, поділена на висоту постера, з обрізанням. Одна міра для обох осей, щоб чутливість не залежала від ширини hero. `rect` — обгортки: вона не трансформується.
- `leanFrom({ beta, gamma }, screenAngle)` — нахил пристрою в осях екрана, у градусах. Рахується через вектор «вгору» в осях пристрою, а не прямо з кутів: біля вертикалі `gamma` стрибає на 180° (gimbal lock), а вектор — ні.

  ```
  ux = −cosβ·sinγ,  uy = sinβ,  uz = cosβ·cosγ
  sx = ux·cos a − uy·sin a,  sy = ux·sin a + uy·cos a      (a — screen.orientation.angle)
  x = asin(−sx),  y = atan2(sy, uz)
  ```
- `tiltFromLean(lean, neutral)` — різниця (для `y` — з переходом через ±180°), поділена на 20°, з обрізанням.

Постер повертається в той самий бік, що й пристрій, підсилюючи рух.

### D3. Хук `usePosterTilt(ref)`

Викликає `HeroPoster`; `ref` — обгортка. Пише змінні прямо в `style` обгортки, стану React не має. Дві дії: `follow(tilt)` — `--tilt-x`, `--tilt-y`, `--sway: 0`; `release()` — прибрати всі три. Перший `follow` і `release` нахиленого постера йдуть через FLIP (D1). Reduced motion — жодної підписки; cleanup ефекту кличе `release()`.

**Курсор.** Нативні `pointermove` і `pointerleave` на `closest('[data-tilt-area]')` — це `<section>` трьох hero; без такого предка — сама обгортка. `pointerType: 'touch'` ігнорується. Відкинуто пропс із ref'ом hero: три сторінки мусили б заводити ref лише заради цього.

**Датчик.** Лише коли `(hover: none) and (pointer: coarse)` і постер на екрані (`useInView`). Порожні `beta` / `gamma` пропускаються.
- Перше значення — нейтраль; нахил починається, коли пристрій відхилився на ≥ 2°.
- Кожен рух на ≥ 2° від останньої опорної точки перезапускає таймер 3 s. Таймер спрацював — `release()`, наступне значення стає новою нейтраллю. Так само після зміни `screen.orientation.angle`.

Один механізм дає і «без руху — похитується», і нову нейтраль, коли людина сіла чи лягла.

### D4. Дозвіл iOS — `src/lib/deviceOrientation.ts`

`DeviceOrientationEvent.requestPermission` є в iOS / iPadOS, а також у свіжому Chromium (виявлено на apply, Chromium 159); у типах DOM його немає — вузький тип тут.

- Немає `DeviceOrientationEvent` → датчика немає.
- Немає `requestPermission` → слухати одразу.
- Є → спершу тиха спроба без дотику: якщо дозвіл уже дано, вона поверне `granted`, якщо відмовлено — `denied`. Рішення ще немає — запиту на екрані теж немає: iOS відхиляє проміс, Chromium відповідає `prompt`. Тоді хук чекає `click` на обгортці й кличе `requestPermission()` прямо в обробнику. Будь-яка відповідь знімає обробник: `granted` — слухати, решта — похитуватися.

Обробник клацання — нативний і лише в цьому стані, тож на інших пристроях постер лишається неклікабельним декором. З клавіатури дії немає навмисно: це прикраса без змісту.

### D5. Бюджет

Без three.js, текстур, canvas і нових залежностей; +1 `div`. Робота JS — лише в обробниках подій: один `getBoundingClientRect` і три записи змінних; на вході й виході — ще FLIP з одним примусовим перерахунком стилів. Fallback — теперішнє похитування. Картинка, `sizes` і preload не змінюються, тож LCP той самий.

## Відхилення від дошок

1. Дошка не показує, як дістати дозвіл на iPhone. Запит відкриває дотик до постера, підказки немає (рішення користувача).
2. Найбільший нахил — 16° / 6° в обидва боки; на `R3F` мініатюра хитається до 24°, але на `Detail` крайні кути 16° / 6°.
3. Журнал називає лише Movie / TV. Сезон і людина мають той самий `HeroPoster`, тож рухаються так само.
4. «Cursor tilts it» і «Tilt your phone» на `R3F` — підписи до концепту; на сторінках їх немає.

## Що тут вчити

- **FLIP** — як плавно пройти між двома станами, які CSS перемикає миттєво: [FLIP Your Animations](https://aerotwist.com/blog/flip-your-animations/). Дивитися: `switchSmoothly` в `usePosterTilt.ts`, `poster-follow` в `app.css`.
- **Перехід проти анімації** — чому зміна `animation-name` не запускає `transition`: [CSS Transitions, Starting](https://drafts.csswg.org/css-transitions/#starting). Дивитися: D1, два шари замість одного.
- **Стан поза React** — коли писати в `style` через ref, а не `setState`: [React, Manipulating the DOM with Refs](https://react.dev/learn/manipulating-the-dom-with-refs). Дивитися: `usePosterTilt`.
- **Кути Ейлера й gimbal lock** — чому `gamma` стрибає і як допомагає вектор: [Device Orientation](https://www.w3.org/TR/orientation-event/). Знадобиться у three.js (`Euler` проти `Quaternion`). Дивитися: `leanFrom`.
- **Transient activation** — чому дозвіл просять лише в обробнику дотику: [MDN](https://developer.mozilla.org/en-US/docs/Glossary/Transient_activation). Дивитися: `deviceOrientation.ts`.

## Risks / Trade-offs

- [`var()` у keyframes поводиться по-різному] → справдилося у Firefox, звідси FLIP (D1). Миттєве перемикання `--sway` перевірено в Chromium, WebKit і Firefox; Firefox не входить у проєкти Playwright, тож e2e його не стереже.
- [Playwright WebKit на macOS не рендерить `preserve-3d`] → e2e звіряють обчислені стилі, а вигляд — вручну в Safari.
- [Справжній датчик e2e не покривають] → у Chromium подія синтетична, дозвіл iOS — RTL зі стабом. Напрями, альбомна орієнтація й тиха спроба на iOS — на пристроях (задача 4.3), HTTPS обов'язковий. Netlify станом на 2026-12-18 недоступний, тож ця перевірка може бути відкладена разом із перевіркою деплою змін 8–11.
- [Про нахил на iPhone ніхто не здогадається] → прийнято: без дотику постер похитується.
- [Пороги 2° / 3 s / 20° підібрано без пристрою] → константи в одному місці, уточнити в 4.3.

## Migration Plan

Звичайний реліз. Відкат — revert коміту: даних, адрес і текстів зміна не торкається.
