---
paths:
  - "src/components/home/**"
  - "/src/routes/index.tsx"
  - "src/components/ui/CardRow*"
  - "src/lib/hooks/**"
  - "src/lib/ringDragStep.ts"
  - "tests/e2e/home.spec.ts"
  - "tests/e2e/home-ring.spec.ts"
---

# Головна

Зміни `page-home` і `3d-home-poster-ring`, вимоги — spec `home-page`, ui-kit «Card row», document-shell
«Title template». Компоненти — `src/components/home/`.

- **Роут** `src/routes/index.tsx`: фабрика `homeQueries()` (hero + три тренди,
  мова в момент виклику) → `loader` з чотирма `ensureQueryData` паралельно →
  чотири `useSuspenseQuery` → `HomeHero` + `TrendingRows`. `head` — лише опис;
  заголовок — назва сайту від `seo()`.
- **Спільний кеш з `/trending`:** вхід трендів (`type: 'all'`, `page: 1`) — рівно
  той, що будує `/trending`, тож «Show all» не робить запиту. Людей з рядів
  фільмів прибирає `TrendingRows`, а не сервер — не розщеплювати ключ.
- **Стан hero** — `useHeroCarousel({ total, canAutoplay })` (писав користувач):
  необмежена `position` (кільце крутиться на −36° · position), `index` =
  `mod(position, total)`, автокрок — один `setTimeout` в ефекті з залежністю
  від `position`, `lastChange` для live-області. Поточний фільм — не в адресі.
- **`canAutoplay`** у `HomeHero` = не reduced motion · hero на екрані · вкладка
  видима · немає фокуса з клавіатури (`:focus-visible`) всередині hero · кільце не тримають.
  Браузерні хуки — `src/lib/hooks/` (`useMediaQuery`, `useReducedMotion`, `useInView`,
  `useDocumentVisible`, `useDebouncedValue`, `useSyncExternalStore` де можна); перевикористовувати.
- **`PosterRing`** — CSS-3D-кільце (10 слотів над 20 фільмами, `ringSlots`),
  `aria-hidden`: усе, що вміють жести, є й кнопками. Стану не має: читає
  `position`, просить `onMove` / `onOpen`, каже `onDragChange`. Шари світла — утиліти `beam` / `motes` /
  `pool` (`--clip` — форма променя), анімації `animate-sway` / `animate-dust`.
- **Жести кільця:** клік (`slotDelta`: 0 — відкрити фільм, інакше стати наперед) і
  перетягування (`useRingDrag`, спільний з кільцем фото людини; крок —
  `ringStepWidth`).
- **3D-двійник** — `PosterRingScene` на `/e2e-ring`: різниці з CSS не видно, тож на
  головній three.js немає (рішення користувача 2026-12-22). Розміри обох —
  `ringGeometry.ts`: міняєш розмір чи радіус у `PosterRing` — міняй і там.
- **Вказівник крізь текст:** контейнер тексту накриває кільце, тож він
  `pointer-events-none`, а кожен текст, кнопка й керування —
  `pointer-events-auto`. Новий елемент у hero без цього класу не клікнути.
- **Зерно** — утиліта `grain`, прямо в секції, а не в шарі декору: `overlay`
  змішується лише в межах свого stacking context.
- **Висота hero від md — рівно 440** (`md:h-110`), щоб ряди під ним не
  стрибали: h1 — `hero-title` (56 → 88 px плавно, до 3 рядків), опис —
  `fit-lines` (обрізка по цілих рядках у висоту, що лишилась; «…» — число
  рядків у `--fit-lines` від хука `useFitLines`, який тримає висоту обгортки
  опису, як без JS). Обидві утиліти — в `app.css`; решта блоків hero —
  `shrink-0`. Mobile — висота за вмістом, опис до 5 рядків (`fit-lines-max-5`);
  хедер на дошках лежить поверх сторінки, тож їхні відступи hero рахуються мінус 60.
- **Автопрокрутка hero** стоїть, щойно кільце почало ховатися під хедер
  (`useInView` з `threshold` / `rootMargin`): на mobile крок змінює висоту hero.
- **Live-область hero** — `aria-live` `off`, після дії користувача `polite`;
  кнопки поза нею. Керування hero і стрілки `CardRow` — лише після
  `useHydrated()`: без JS їх немає, ряди гортаються браузером.
- **`CardRow`** — scroll-snap + `scrollBy` на одну картку (з проміжком) + `IntersectionObserver`
  на крайніх `li` для стану стрілок; `variant` `media` (5 на desktop,
  `card-row-5`) чи `people` (6, `card-row-6`), mobile — 128 px.
- **Тести:** jsdom-стаби `tests/unit/intersectionObserver.ts`,
  `tests/unit/resizeObserver.ts`, `tests/unit/matchMedia.ts`; hero в RTL — фільми з `loadHomeHero` на MSW
  (`vi.mock('@/tmdb/cache.server')`). e2e `tests/e2e/home.spec.ts` — автопрокрутка
  через `page.clock` (пауза після гідратації, далі `runFor`); жести —
  `home-ring.spec.ts`, місця постерів рахує `posterAt` (`tests/e2e/ring.ts`). Холодний dev-сервер
  прогріває проєкт `warmup`; з `--no-deps` перші тести можуть не дочекатися гідратації за 5 с. Опора головної в
  інших e2e — `data-testid="home-hero"`. **Playwright WebKit на macOS не
  рендерить `preserve-3d`** — кільце в Safari звіряти вручну.
