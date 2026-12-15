# home-page Specification

## Purpose

Головна сторінка Filmoteka: hero з кільцем популярних фільмів і автопрокруткою, три ряди трендів з переходами на повні списки, а також як головна називається в документі, кешується і працює без JavaScript.

## Requirements

### Requirement: Home page content

Головна (`/`, `/uk`) SHALL складатися з таких частин, згори донизу:
1. hero «Popular movies» — популярні фільми першої сторінки;
2. ряд «Trending today» — фільми й серіали, що в тренді сьогодні;
3. ряд «Trending people» — люди, що в тренді сьогодні;
4. ряд «Trending this week» — фільми й серіали, що в тренді цього тижня.

Кожен ряд має заголовок другого рівня і закінчується посиланням на повний список:

| Ряд | Посилання | Адреса |
|---|---|---|
| Trending today | «Show all trending today» | `/trending` |
| Trending people | «Show all trending people» | `/trending?type=person` |
| Trending this week | «Show all trending this week» | `/trending?time=week` |

Ряди фільмів і серіалів MUST NOT містити людей, навіть коли тренди їх містять. Кожен запис ряду MUST бути карткою свого типу (spec `ui-kit`, «Media card», «Person cards»): фільм і серіал з однаковим числовим id — різні картки. Ряд, у якому немає жодного запису, MUST NOT показуватися.

Усі тексти, посилання й дані — мовою адреси.

#### Scenario: Sections in order
- **WHEN** відкрито `/`
- **THEN** видно hero «Popular movies», далі заголовки «Trending today», «Trending people», «Trending this week» у цьому порядку

#### Scenario: Show all keeps the language
- **WHEN** на `/uk` активовано «Показати все, що у тренді цього тижня»
- **THEN** відкривається `/uk/trending?time=week`

#### Scenario: People are only in their row
- **WHEN** тренди за сьогодні містять фільм, серіал і людину
- **THEN** у ряду «Trending today» — фільм і серіал, а людина — лише в ряду «Trending people»

### Requirement: Hero shows the current popular movie

Hero SHALL показувати один поточний фільм зі списку популярних. Спершу поточний — перший фільм списку. Для поточного фільму видно:
- бейдж «#N Popular movie», де N — місце фільму в списку, від 1;
- бейдж «18+», якщо фільм для дорослих;
- рейтинг, рік виходу і до трьох жанрів мовою сторінки;
- назву — заголовок першого рівня сторінки;
- опис; якщо опису мовою сторінки немає — англійський (spec `tmdb-data`, «Localized data with English fallback»);
- посилання «More details» на сторінку фільму і «All popular» на `/movies?type=popular`.

Невідоме значення (рейтинг, рік, жанри, опис) MUST NOT показуватися — ні нулем, ні порожнім місцем під нього.

Від ширини 768 px висота hero MUST NOT залежати від поточного фільму: вміст під hero не зсувається при зміні фільму. Назва — до трьох рядків; опис, що не вміщується, обрізається по цілих рядках і закінчується «…».

Поруч з текстом (desktop) або над ним (mobile) показано кільце постерів популярних фільмів: поточний спереду, виділений світлом, решта притемнені. Кільце — декоративне: воно MUST бути приховане від допоміжних технологій і не перехоплювати кліків.

#### Scenario: First movie on load
- **WHEN** відкрито `/`
- **THEN** заголовок першого рівня — назва першого популярного фільму, бейдж — «#1 Popular movie», «More details» веде на сторінку цього фільму

#### Scenario: All popular link
- **WHEN** на `/uk` активовано «Усі популярні»
- **THEN** відкривається `/uk/movies?type=popular`

#### Scenario: Overview falls back to English
- **WHEN** на `/uk` поточний фільм не має українського опису
- **THEN** hero показує його англійський опис

#### Scenario: Hero height does not depend on the movie
- **WHEN** на ширині 768, 1024 чи 1440 px перебрано всі фільми кнопкою «Next movie»
- **THEN** висота hero для кожного фільму та сама, а опис закінчується над кнопками й не обрізає рядок посередині; обрізаний опис закінчується «…» на останньому видимому рядку

#### Scenario: Ring is hidden from assistive technologies
- **WHEN** hero перевіряється в дереві доступності
- **THEN** постери кільця в ньому відсутні; назва й опис поточного фільму — присутні

### Requirement: Hero carousel controls

Hero SHALL мати групу керування з доступним ім'ям «Popular movies carousel»:
- кнопка «Previous movie» робить поточним попередній фільм, з першого — останній;
- кнопка «Next movie» робить поточним наступний фільм, з останнього — перший;
- лічильник «N / M»: місце поточного фільму і кількість фільмів.

Зміна поточного фільму MUST оновлювати весь вміст hero (бейдж, мету, назву, опис, посилання) і повертати кільце так, щоб поточний постер опинився спереду. Адреса сторінки при цьому MUST NOT змінюватися.

#### Scenario: Next movie
- **WHEN** на `/` натиснуто «Next movie»
- **THEN** заголовок першого рівня — назва другого популярного фільму, бейдж «#2 Popular movie», лічильник «2 / 20»

#### Scenario: Previous from the first wraps
- **WHEN** на `/` одразу натиснуто «Previous movie»
- **THEN** поточний — двадцятий фільм, лічильник «20 / 20»

### Requirement: Hero autoplay

Hero SHALL сам переходити до наступного фільму кожні 5 секунд, по колу. Ручний крок («Previous movie», «Next movie») MUST починати відлік 5 секунд заново.

Кнопка «Pause autoplay» SHALL зупиняти автопрокрутку; натиснута кнопка позначена (`aria-pressed="true"`) і повертає автопрокрутку. Пауза, поставлена користувачем, MUST тривати, доки він сам її не зніме.

Автопрокрутка MUST стояти, поки:
- користувач просить менше руху (`prefers-reduced-motion: reduce`) — тоді кнопки паузи немає, а стрілки працюють;
- hero повністю поза екраном;
- вкладка прихована;
- фокус з клавіатури всередині hero (посилання чи кнопка, на які перейшли клавішею Tab) — щоб посилання «More details» не змінило ціль під фокусом.

Коли hero повертається на екран, вкладка стає видимою або фокус з клавіатури виходить з hero, автопрокрутка продовжується, якщо користувач не ставив паузу. Клік мишею по стрілці автопрокрутку не зупиняє.

#### Scenario: Advances after five seconds
- **WHEN** `/` відкрито й минуло 5 секунд без дій користувача
- **THEN** поточний — другий фільм, лічильник «2 / 20»

#### Scenario: Manual step restarts the countdown
- **WHEN** через 4 секунди після відкриття натиснуто «Next movie»
- **THEN** поточний — другий фільм, і він лишається поточним ще 5 секунд

#### Scenario: Paused by the user
- **WHEN** натиснуто «Pause autoplay» і минуло 10 секунд
- **THEN** поточний фільм не змінився, кнопка має `aria-pressed="true"`

#### Scenario: Reduced motion
- **WHEN** `/` відкрито з `prefers-reduced-motion: reduce` і минуло 10 секунд
- **THEN** поточний — перший фільм, кнопки паузи немає, «Next movie» робить поточним другий

#### Scenario: Out of view
- **WHEN** сторінку прокручено так, що hero поза екраном, і минуло 10 секунд
- **THEN** поточний фільм не змінився

#### Scenario: Keyboard focus holds the movie
- **WHEN** клавішею Tab фокус переведено на «More details» і минуло 10 секунд
- **THEN** поточний фільм не змінився; після переходу фокусу за межі hero автопрокрутка продовжується

### Requirement: Hero change announcements

Зміна поточного фільму після дії користувача (кнопки «Previous movie», «Next movie») SHALL оголошуватися допоміжним технологіям ввічливо (без переривання). Кроки автопрокрутки MUST NOT оголошуватися.

#### Scenario: Manual change is announced
- **WHEN** натиснуто «Next movie»
- **THEN** вміст поточного фільму в hero належить до ввічливої live-області

#### Scenario: Autoplay is silent
- **WHEN** автопрокрутка змінила поточний фільм без дій користувача
- **THEN** live-область hero вимкнена

### Requirement: Home document title and description

Головна SHALL мати заголовок документа — назву сайту мовою сторінки, як сторінка без власної назви (spec `document-shell`, «Title template»): `Filmoteka` англійською, `Фільмотека` українською. Опис документа — «Trending movies, series, tv shows, actors and members of film crews.» і його переклад.

#### Scenario: Ukrainian title and description
- **WHEN** відкрито `/uk`
- **THEN** заголовок документа — «Фільмотека», опис — «Трендові фільми, серіали, телешоу, актори та члени знімальних груп.»

### Requirement: Home data is shared with list pages

Дані головної SHALL мати клас свіжості `list` (spec `tmdb-data`). Документ головної MUST кешуватися на CDN не довше 1 години.

Ряди «Trending today» і «Trending this week» MUST бути тими самими записами кешу, що й перша сторінка `/trending` і `/trending?time=week` тією самою мовою (spec `list-pages`, «List data is shared and cached as a list»). Перехід «Show all» з головної, поки дані свіжі, MUST NOT запитувати ці тренди вдруге.

#### Scenario: Home document cache header
- **WHEN** сервер віддає `/`
- **THEN** CDN-заголовок відповіді дозволяє кешувати її 1 годину

#### Scenario: Show all without a new request
- **WHEN** на `/` активовано «Show all trending today»
- **THEN** `/trending` показує ті самі тренди без нового запиту до сервера

### Requirement: Home works without JavaScript

Без JavaScript головна SHALL показувати hero з першим фільмом, усі три ряди з картками і всі посилання (картки, «More details», «All popular», «Show all…»). Ряди MUST прокручуватися горизонтально засобами браузера.

#### Scenario: Server-rendered home
- **WHEN** `/uk` відкрито з вимкненим JavaScript
- **THEN** видно назву першого популярного фільму українською, картки всіх трьох рядів і посилання «Показати все, що у тренді сьогодні»
