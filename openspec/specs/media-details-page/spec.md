# media-details-page Specification

## Purpose

Сторінка фільму й серіалу Filmoteka: hero тайтлу, статистика, опис і факти, навігація секціями, сезони, cast і crew, відео з програвачем, рекомендації й відгуки з дозавантаженням, творці, мережі й компанії з попапом організації, тренди того ж типу. Також як сторінка називається в документі, коли дає 404, що з неї сервер віддає в HTML і як вона працює без JavaScript.

## Requirements

### Requirement: Details addresses

Сторінка фільму SHALL бути за адресою `/movies/<id>`, серіалу — `/tv-shows/<id>`, українською — з префіксом `/uk`. `<id>` — додатне ціле число TMDB без знаків і ведучих нулів.

Невалідний `<id>` (`abc`, `0`, `-5`, `1.5`, `0550`) MUST давати сторінку «не знайдено» зі статусом 404, а не сторінку помилки. Те саме — для id, якого немає в TMDB. Обидва випадки MUST поводитися однаково при відкритті адреси й при переході в браузері.

#### Scenario: Movie page
- **WHEN** відкрито `/movies/550`
- **THEN** показано сторінку фільму «Fight Club»

#### Scenario: Ukrainian TV page
- **WHEN** відкрито `/uk/tv-shows/1396`
- **THEN** показано сторінку серіалу «Пуститися берега» українською

#### Scenario: Invalid id
- **WHEN** відкрито `/movies/abc`
- **THEN** відповідь має статус 404 і показує сторінку «не знайдено»

#### Scenario: Unknown title
- **WHEN** відкрито `/tv-shows/999999999`, якого немає в TMDB
- **THEN** відповідь має статус 404 і показує сторінку «не знайдено»

### Requirement: Details page content

Сторінка SHALL складатися з таких частин, згори донизу:
1. hero;
2. Overview і факти;
3. таби секцій;
4. Seasons (лише серіал);
5. Cast;
6. Crew;
7. Videos;
8. Networks (лише серіал);
9. Production companies;
10. Recommendations;
11. Reviews;
12. Trending today.

Частина без даних MUST NOT показуватися: ні заголовок, ні порожня рамка. Заголовок кожної частини, крім hero, — другого рівня. Усі тексти, дати, числа, назви мов і країн, посилання — мовою адреси. Для частин, у яких TMDB не має перекладу, діє англійський фолбек (spec `tmdb-data`).

#### Scenario: Movie sections in order
- **WHEN** відкрито `/movies/550`
- **THEN** заголовки другого рівня йдуть у порядку Overview, Cast, Crew, Videos, Production companies, Recommendations, Reviews, Trending today; Seasons і Networks немає

#### Scenario: TV sections in order
- **WHEN** відкрито `/tv-shows/1396`
- **THEN** заголовки другого рівня йдуть у порядку Overview, Seasons, Cast, Crew, Videos, Networks, Production companies, Recommendations, Reviews, Trending today

#### Scenario: Empty section is hidden
- **WHEN** у тайтлу немає жодного відео
- **THEN** на сторінці немає частини Videos і її таба

### Requirement: Details hero

Hero SHALL містити:
- бекдроп тайтлу із затемненням як декор (без доступного імені); без бекдропа — лише фон;
- хлібні крихти: «Home / Movies / <назва>» або «Home / TV Shows / <назва>»;
- постер тайтлу або плейсхолдер без картинки;
- бейджі: тип (MOVIE / TV SHOW) акцентом, рік (фільм — рік виходу, серіал — рік старту), «18+» для дорослого тайтлу;
- назву — заголовок першого рівня; під нею слоган, якщо він є;
- плитки статистики (вимога «Details statistics»), жанри бейджами, посилання на соцмережі;
- творців серіалу (Creators) з підписом «Created by»: рядки людей (ui-kit «Person rows», без посади), кожен — посилання на сторінку людини; немає творців — немає й підпису. На ширині від 1320 px творці стоять праворуч від назви й плиток, на меншій — над кнопками;
- кнопки «Watch trailer» (є хоча б одне відео) і «Similar movies» / «Similar TV shows» (TMDB має схожі тайтли).

Посилання на соцмережу MUST мати доступне ім'я — назву мережі (IMDb, Wikidata, Facebook, Instagram, X, TikTok, YouTube) — і відкриватися в новій вкладці. Невідомий рік, слоган, жанри чи соцмережі MUST NOT давати порожніх елементів. «Similar movies» веде на `/movies/<id>/similar`, «Similar TV shows» — на `/tv-shows/<id>/similar`, поточною мовою.

Постер на ширині від 768 px — 350 × 525, на меншій — 136 × 204. Він похитується й нахиляється за курсором або пристроєм (spec `ui-kit`, «Hero poster tilt»). Коли користувач просить менше руху (`prefers-reduced-motion`), постер нерухомий.

#### Scenario: Movie hero
- **WHEN** відкрито `/movies/550`
- **THEN** h1 — «Fight Club», бейджі «MOVIE» і «1999», слоган «Mischief. Mayhem. Soap.», крихти «Home / Movies / Fight Club»

#### Scenario: Social link names
- **WHEN** у фільму є IMDb, Wikidata і Facebook, а Instagram і X немає
- **THEN** у hero рівно три посилання соцмереж з іменами «IMDb», «Wikidata», «Facebook»

#### Scenario: Creators in TV hero
- **WHEN** відкрито `/tv-shows/1396`
- **THEN** у hero під підписом «Created by» — «Vince Gilligan» з посиланням на його сторінку; заголовка «Creators» на сторінці немає

#### Scenario: No trailer button without videos
- **WHEN** у тайтлу немає відео
- **THEN** кнопки «Watch trailer» немає

#### Scenario: Similar button keeps the language
- **WHEN** на `/uk/movies/550` активовано «Схожі фільми»
- **THEN** відкривається `/uk/movies/550/similar`

### Requirement: Details statistics

Плитки статистики SHALL показувати:
- **User score** — оцінку TMDB 0–10 з одним знаком після коми в кільці, заповненому пропорційно оцінці, і кількість голосів з правильною формою множини;
- для фільму — тривалість «2h 19m» з підписом «runtime»;
- для серіалу — кількість сезонів і кількість епізодів з правильними формами множини.

Невідоме значення MUST NOT показуватися нулем: плитки немає. Оцінка без голосів — невідома.

#### Scenario: Movie stats
- **WHEN** відкрито `/movies/550`
- **THEN** User score — «8.4», «33,595 votes», тривалість — «2h 19m»

#### Scenario: Ukrainian plural
- **WHEN** відкрито `/uk/tv-shows/1396`
- **THEN** плитки кажуть «5 сезонів» і «62 епізоди»

#### Scenario: Unknown runtime
- **WHEN** TMDB не знає тривалості фільму
- **THEN** плитки тривалості немає, «0 min» ніде не показано

### Requirement: Overview and facts

Overview SHALL показувати опис тайтлу. Довгий опис обрізано: на ширині від 768 px — до 9 рядків, на меншій — до 5. Розгортання — вимога ui-kit «Expandable text».

Факти — список «назва: значення»:
- фільм: Release, Original language, Budget, Revenue, Spoken languages, Countries, WebSite;
- серіал: First air date, Last air date, Type, Original language, Spoken languages, Countries, WebSite.

Дати — повним форматом мови сторінки. Гроші — у доларах США без копійок. Мови й країни — назвами мовою сторінки через « • », повністю. Тип серіалу — перекладений підпис TMDB. WebSite — посилання, що відкривається в новій вкладці. Факт із невідомим значенням MUST NOT показуватися.

#### Scenario: Movie facts
- **WHEN** відкрито `/movies/550`
- **THEN** Release — «October 15, 1999», Budget — «$63,000,000», Revenue — «$100,853,753»

#### Scenario: TV facts in Ukrainian
- **WHEN** відкрито `/uk/tv-shows/1396`
- **THEN** Type — перекладений підпис «Scripted», дати й мови — українською

#### Scenario: Unknown fact is hidden
- **WHEN** TMDB не знає типу серіалу й мови оригіналу
- **THEN** рядків «Type» і «Original language» немає

### Requirement: Details section tabs

Сторінка SHALL мати навігацію секціями (ui-kit «Section tabs») з такими пунктами, у порядку секцій: Seasons (серіал), Cast, Crew, Videos, Networks (серіал), Production companies, Recommendations, Reviews. Пункт MUST бути лише для секції, яку показано.

Лічильник біля пункту: Seasons — кількість сезонів на сторінці, Cast і Crew — кількість різних людей, Videos — кількість відео, Networks — кількість мереж, Production companies — кількість компаній, Reviews — загальна кількість відгуків TMDB. У Recommendations лічильника немає.

#### Scenario: Movie tabs
- **WHEN** відкрито `/movies/550` і відгуки отримано
- **THEN** навігація секціями має пункти Cast, Crew, Videos, Production companies, Recommendations, Reviews з лічильниками Production companies «5» і Reviews «14»

#### Scenario: Tab jumps to its section
- **WHEN** активовано пункт «Crew»
- **THEN** сторінка прокручується так, що заголовок «Crew» видно під хедером і навігацією, а адреса закінчується на `#crew`

### Requirement: Seasons

Частина Seasons серіалу SHALL показувати картку кожного сезону: постер, назву, дату виходу, кількість епізодів, рейтинг. Сезон «Specials» (номер 0) — останнім, решта — за номером. Невідомі дата, кількість епізодів чи рейтинг MUST NOT показуватися.

Картка сезону — посилання на `/tv-shows/<id>/season/<номер>` поточною мовою. На ширині від 768 px сезони — у сітці, на меншій — у стовпчик.

#### Scenario: Specials last
- **WHEN** відкрито `/tv-shows/1396`
- **THEN** картки йдуть «Season 1» … «Season 5», «Specials»

#### Scenario: Season link
- **WHEN** на `/uk/tv-shows/1396` активовано картку «Сезон 2»
- **THEN** відкривається `/uk/tv-shows/1396/season/2`

### Requirement: Cast and crew

Cast SHALL бути рядом-каруселлю (ui-kit «Card row», варіант Cast) з карток людей: фото 2:3 або ініціали, ім'я, персонаж. Людина з кількома ролями — одна картка з усіма персонажами. Порядок — як у TMDB.

Crew SHALL бути списком за відділами TMDB з перекладеними назвами відділів. Першими йдуть Directing, Writing і Production, решта — за кількістю людей. У відділі людина — один рядок (ui-kit «Person rows») з усіма посадами через кому. Відділи стоять сіткою: 1 колонка на mobile, 2 від md, 3 від lg, 4 від xl. На всіх ширинах секція згорнута до трьох рядів людей: від 768 px видно лише перший ряд відділів, у кожному — перших трьох; на меншій ширині (відділи стовпчиком) — перших трьох людей підряд, хоч із кількох відділів (у першому відділі одна людина — ще двоє з наступного). Якщо щось сховано, під секцією по центру одна кнопка «Show more» (стиль «Load more»), що показує всі відділи повністю, і «Show less», що згортає їх знову; де ховати нічого — кнопки немає. Згорнута секція MUST NOT тримати в документі сторінки більше за перші чотири відділи по три людини: решту додає «Show more», без запиту до сервера, і прибирає «Show less». Без JavaScript кнопки немає і Crew показано повністю, кожна людина — один раз.

Кожна картка й рядок — посилання на сторінку людини поточною мовою.

#### Scenario: Merged roles
- **WHEN** у credits фільму одна людина двічі в cast з різними персонажами
- **THEN** у Cast одна картка цієї людини, підпис містить обох персонажів

#### Scenario: Crew departments first
- **WHEN** відкрито `/movies/550`
- **THEN** перший відділ Crew — «Directing», другий — «Writing»

#### Scenario: Crew collapsed
- **WHEN** відкрито `/movies/550`, де в Production більше трьох людей
- **THEN** видно лише перший ряд відділів (на 1440 — Directing, Writing, Production і четвертий), у кожному не більше трьох людей, і під секцією одна кнопка «Show more»; після неї — усі люди всіх відділів і «Show less»

#### Scenario: Crew collapsed on mobile
- **WHEN** у вікні 390 у першому відділі Crew одна людина, а в наступних більше
- **THEN** видно трьох людей: одну з першого відділу і двох з наступного; решта схована до «Show more»

#### Scenario: Folded crew is not in the document
- **WHEN** відкрито `/movies/550`, де в Crew 11 відділів і 187 рядків людей
- **THEN** у секції Crew 11 посилань на людей; після «Show more» — 187, запитів до сервера за ними немає; після «Show less» — знову 11, фокус лишається на кнопці

#### Scenario: Crew without JavaScript
- **WHEN** `/movies/550` відкрито без JavaScript
- **THEN** кожен відділ Crew показано повністю, кнопок «Show more» немає

#### Scenario: Person link
- **WHEN** на `/uk/movies/550` активовано картку людини в Cast
- **THEN** відкривається `/uk/people/<id людини>`

### Requirement: Videos

Частина Videos SHALL бути рядом прев'ю (ui-kit «Video previews and player»): спершу Trailer, далі Teaser, Clip, решта; усередині типу — новіші вище. Під прев'ю — назва, тип мовою сторінки, «YouTube» і дата публікації.

«Watch trailer» у hero MUST відкривати програвач з першим відео частини Videos.

#### Scenario: Trailer first
- **WHEN** у фільму є Featurette і два Trailer
- **THEN** у ряду спершу два Trailer, потім Featurette

#### Scenario: Watch trailer opens the player
- **WHEN** на `/movies/550` активовано «Watch trailer»
- **THEN** відкривається програвач з першим відео ряду, лічильник «1 / 3»

### Requirement: Recommendations with load more

Recommendations SHALL бути сіткою медіа-карток (ui-kit «Card grid») рекомендованих тайтлів того самого типу. Спершу показано першу сторінку TMDB. Поки сторінки є, під сіткою кнопка «Load more». Вона додає наступну сторінку в кінець сітки, не прокручуючи сторінку й не замінюючи показаного.

Під час дозавантаження кнопка в стані завантаження (ui-kit «Buttons and badges»). Помилка дозавантаження MUST NOT ховати вже показані картки: під сіткою — повідомлення про помилку й кнопка повторити, яка запитує ту саму сторінку знову. Фільм і серіал з однаковим id, що прийшли з різних сторінок, — різні картки.

#### Scenario: Load more appends
- **WHEN** на `/movies/550` активовано «Load more»
- **THEN** у сітці 40 карток: 20 перших на своїх місцях, за ними 20 з другої сторінки

#### Scenario: Load more failure keeps the grid
- **WHEN** запит другої сторінки рекомендацій завершився помилкою
- **THEN** 20 карток першої сторінки лишаються, видно повідомлення про помилку й кнопку повтору; повтор показує другу сторінку

#### Scenario: No more pages
- **WHEN** показано останню сторінку рекомендацій
- **THEN** кнопки «Load more» немає

### Requirement: Reviews

Reviews SHALL показувати відгуки TMDB, спершу шість. «Load more» показує ще шість. Коли отримані відгуки скінчилися, а в TMDB є наступна сторінка, «Load more» запитує її. Кнопки немає, коли показано всі відгуки TMDB. Помилка запиту — як у «Recommendations with load more»: показане лишається, є повтор.

Картка відгуку: аватар автора (фото або перша літера імені), ім'я, `@username` (якщо є), оцінка автора (якщо є), текст із розгортанням (ui-kit «Expandable text»), дати «Created» і «Updated» мовою сторінки. Відгук з порожнім текстом MUST NOT показуватися, зокрема коли в ньому є лише розмітка. Відгуки однакові на en- і uk-сторінках, текст — мовою автора.

Жирний і курсив автора MUST бути видно в тексті й доступні допоміжним технологіям як виділення. Символів розмітки (tmdb-data «Review text without markup») у тексті немає. Текст відгуку MUST NOT містити посилань.

#### Scenario: Six first
- **WHEN** відкрито `/movies/550`, у якого 14 відгуків
- **THEN** показано 6 відгуків і кнопку «Load more»

#### Scenario: Load more reveals six
- **WHEN** на `/movies/550` двічі активовано «Load more»
- **THEN** показано всі 14 відгуків і кнопки «Load more» немає

#### Scenario: Review without rating
- **WHEN** автор відгуку не поставив оцінки
- **THEN** у картці немає бейджа оцінки, «0» ніде не показано

#### Scenario: Emphasis instead of markup
- **WHEN** відкрито `/movies/550` або `/uk/movies/550`, де r96sk написав `<em>'Fight Club'</em>`, а Wuchak почав відгук із `**_…_**`
- **THEN** «'Fight Club'» показано курсивом, перший рядок відгуку Wuchak — жирним курсивом, а `<em>`, `**` і `_` у тексті цих відгуків немає

### Requirement: Networks and production companies

Networks (серіал) і Production companies (фільм і серіал) SHALL бути картками організацій: лого (або ініціали без лого), назва, країна мовою сторінки (якщо відома) і кнопка «i» з доступним ім'ям «About <назва>».

Кнопка «i» MUST відкривати попап організації, прив'язаний до неї. Він показує сайт (посилання в новій вкладці), штаб-квартиру, материнську компанію й опис з розгортанням (ui-kit «Expandable text»), лише відомі поля, у такому порядку. Стани попапа:
- поки дані завантажуються — «Loading…»;
- помилка — повідомлення й повтор;
- немає жодного поля — «No data».

Попап закривається повторним натисканням «i», клавішею Esc і кліком поза ним. Відкритий попап одночасно лише один. Дані організації запитуються лише після першого відкриття її попапа.

#### Scenario: Company popup
- **WHEN** на `/movies/550` активовано «About Regency Enterprises»
- **THEN** відкривається попап із даними Regency Enterprises, кнопка «i» позначена як розгорнута

#### Scenario: Popup closes on Escape
- **WHEN** попап організації відкритий і натиснуто Esc
- **THEN** попап закритий, фокус на кнопці «i»

#### Scenario: Network on TV
- **WHEN** відкрито `/tv-shows/1396`
- **THEN** у Networks картка «AMC» з кнопкою «About AMC»

### Requirement: Trending today on details

Унизу сторінки SHALL бути ряд «Trending today» (ui-kit «Card row», варіант медіа) з трендами за сьогодні того самого типу: фільмів на сторінці фільму, серіалів на сторінці серіалу. Під рядом — посилання «All trending movies today» → `/trending?type=movie` або «All trending TV shows today» → `/trending?type=tv`, поточною мовою.

Ряд і перша сторінка повного списку MUST бути одним записом кешу: перехід за посиланням, поки дані свіжі, не запитує їх удруге.

#### Scenario: Trending of the same type
- **WHEN** відкрито `/tv-shows/1396`
- **THEN** у ряду «Trending today» лише серіали, посилання «All trending TV shows today» під ним веде на `/trending?type=tv`

#### Scenario: Show all without a request
- **WHEN** на `/movies/550` активовано «All trending movies today»
- **THEN** відкривається `/trending?type=movie` з тими самими фільмами без нового запиту до сервера

### Requirement: Details document

Заголовок документа SHALL бути назвою тайтлу за шаблоном `<назва> | <назва сайту>` (spec `document-shell`, «Title template»). Опис — «Detailed information about the movie <назва>…» для фільму і «Detailed information about the tv show <назва>…» для серіалу, мовою сторінки.

Документ MUST просити браузер завантажити постер hero першочергово. Бекдроп завантажується з низьким пріоритетом і не ширший за 1280 px.

Документ сторінки деталей MUST кешуватися на CDN не довше 1 години: він містить тренди (клас `list`, spec `tmdb-data`).

#### Scenario: Ukrainian title
- **WHEN** відкрито `/uk/movies/550`
- **THEN** `<title>` — «Бійцівський клуб | Фільмотека»

#### Scenario: Title follows client navigation
- **WHEN** з `/movies` виконано перехід на картку фільму в браузері
- **THEN** `<title>` дорівнює назві цього фільму з назвою сайту

#### Scenario: Details document cache header
- **WHEN** сервер віддає `/movies/550`
- **THEN** CDN-заголовок відповіді дозволяє кешувати її не довше 1 години

### Requirement: Details render on the server

Сервер SHALL відповідати документом, у якому вже є всі частини сторінки з даними, разом із першими шістьма відгуками й пунктом Reviews з лічильником у навігації. Жодна частина MUST NOT дотягуватися окремим запитом браузера після відкриття сторінки, і на місці даних MUST NOT бути скелетона.

Помилка отримання відгуків MUST ховати лише частину Reviews і її пункт у навігації. Решта сторінки працює.

#### Scenario: Reviews in the first response
- **WHEN** сервер віддає `/movies/550`
- **THEN** HTML відповіді вже містить заголовок «Reviews», шість відгуків і пункт навігації «Reviews» з лічильником «14»

#### Scenario: Reviews failure
- **WHEN** запит відгуків завершився помилкою
- **THEN** сторінка показана без частини Reviews і без пункту Reviews у навігації, сторінки помилки немає

### Requirement: Details work without JavaScript

Без JavaScript сторінка SHALL показувати hero, Overview з повним текстом, факти, навігацію секціями як якорі, Seasons, Cast, Crew, прев'ю відео, Networks, Production companies, першу сторінку Recommendations, перші шість відгуків і Trending today з усіма посиланнями. Прев'ю відео без JavaScript — посилання на відео на YouTube, «Watch trailer» — якір частини Videos.

Елементи, яким потрібен JavaScript, MUST NOT показуватися без нього: «Load more», «Read more», кнопки «i», стрілки рядів.

#### Scenario: No-JS details
- **WHEN** `/movies/550` відкрито з вимкненим JavaScript
- **THEN** видно h1 «Fight Club», повний опис без «Read more», Cast, Crew, Recommendations і шість відгуків; кнопок «Load more» і «i» немає

#### Scenario: No-JS video preview
- **WHEN** з вимкненим JavaScript активовано прев'ю відео
- **THEN** відкривається це відео на YouTube
