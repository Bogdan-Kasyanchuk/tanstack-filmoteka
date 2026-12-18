# search Specification

## Purpose

Пошук фільмів, серіалів і людей: сторінка `/search`, стан якої повністю описує адреса, і попап пошуку, який відкриває кнопка в хедері будь-якої сторінки.

## Requirements

### Requirement: Search address

Сторінка пошуку SHALL мати адресу `/search`, а її стан MUST задаватися search params:

| Параметр | Значення | За замовчуванням |
|---|---|---|
| `query` | текст запиту | порожній |
| `type` | `multi`, `movie`, `tv`, `person` | `multi` |
| `adult` | `true`, `false` | `false` |
| `page` | ціле від 1 до 500 | 1 |

Посилання застосунку MUST NOT писати в адресу значення за замовчуванням. Явно вказане значення за замовчуванням MUST показувати той самий вміст, що й адреса без нього. Невідомі search params MUST ігноруватися. Мовний префікс працює за spec `i18n`.

Запит, схожий на число чи інше службове значення (`1917`, `true`), MUST шукатися як текст — і з поля, і з адреси, введеної вручну.

Крайні пробіли запиту MUST NOT впливати на результат.

#### Scenario: Full address
- **WHEN** відкрито `/uk/search?query=the&type=movie`
- **THEN** поле містить «the», поточний фільтр — «Фільми», показано знайдені фільми українською

#### Scenario: Numeric query
- **WHEN** відкрито `/search?query=1917`
- **THEN** відповідь має статус 200 після можливого перенаправлення на канонічну адресу, поле містить «1917», пошук виконано за текстом «1917»

#### Scenario: Language switch keeps the search
- **WHEN** на `/search?query=the&type=tv&page=2` активовано перемикач мови
- **THEN** відкрито українську сторінку з тими самими запитом, типом і номером сторінки

### Requirement: Invalid search address is not found

Сторінка пошуку SHALL показувати сторінку «не знайдено» (spec `app-shell`) з HTTP-статусом 404, коли:
- `type`, `adult` або `page` мають значення поза вимогою «Search address»;
- запит діє, а `page` більша за кількість сторінок результатів.

Сторінка «не знайдено» MUST замінювати сторінку пошуку повністю, без її заголовка й поля. Те саме MUST відбуватися при переході в браузері.

#### Scenario: Unknown type
- **WHEN** відкрито `/search?query=the&type=collection`
- **THEN** відповідь має статус 404 і показує сторінку «не знайдено»

#### Scenario: Malformed adult
- **WHEN** відкрито `/search?query=the&adult=foo`
- **THEN** відповідь має статус 404

#### Scenario: Page beyond the results
- **WHEN** відкрито `/search?query=the&page=50`, а результатів — 3 сторінки
- **THEN** відповідь має статус 404, тексту «Nothing found» немає

### Requirement: Search page content

Сторінка SHALL складатися, згори вниз, з:
- крихт «Home / Search» і h1 «Search»;
- поля пошуку з доступним ім'ям «Search movies, TV shows and people»;
- фільтра типу All / Movies / TV Shows / People (spec `ui-kit`, «Filter tabs»);
- перемикача Adult;
- результатів.

Результати — заголовок другого рівня «Results for “the”» із запитом з адреси, сітка карток свого типу (spec `ui-kit`, «Mixed lists», «Card grid») і пагінація (spec `ui-kit`, «Pagination»).

Усі тексти MUST бути мовою сторінки. Картинки першого ряду сітки MUST вантажитися одразу, решта — ліниво.

Поле, фільтри й перемикач MUST мати видимий індикатор фокуса з клавіатури. На сторінці пошуку жоден пункт навігації MUST NOT бути поточним.

Зміна результатів MUST оголошуватися допоміжним технологіям без переміщення фокуса.

#### Scenario: Results in English
- **WHEN** відкрито `/search?query=the`
- **THEN** показано h1 «Search», заголовок «Results for “the”», картки знайдених фільмів, серіалів і людей та пагінацію, поточний фільтр — «All»

#### Scenario: Pagination keeps the search
- **WHEN** на `/search?query=the&type=movie&adult=true` активовано сторінку 2
- **THEN** відкривається та сама адреса з `page=2`, а запит, тип і Adult незмінні

### Requirement: Search page without a query

Коли запит порожній або коротший за 3 символи без крайніх пробілів, сторінка SHALL показувати замість результатів запрошення «Start your search» з поясненням, що можна шукати і що потрібно щонайменше 3 символи. Тексту «Nothing found», дії «Clear search» і звернення до TMDB MUST NOT бути. Значення `page` у цьому стані не має значення.

Для непорожнього короткого запиту під полем MUST бути підказка «Type at least 3 characters».

#### Scenario: Empty search page
- **WHEN** відкрито `/search`
- **THEN** поле порожнє, показано запрошення «Start your search», жодного запиту пошуку до TMDB не було

#### Scenario: Blank query
- **WHEN** відкрито `/search?query=%20%20%20`
- **THEN** сторінка така сама, як `/search`

#### Scenario: Short query
- **WHEN** відкрито `/search?query=it`
- **THEN** поле містить «it», видно підказку «Type at least 3 characters», запиту пошуку до TMDB не було

### Requirement: Nothing found

Коли запит діє, а результатів немає, сторінка SHALL показувати «Nothing found», пораду перевірити написання й дію «Clear search». Пагінації MUST NOT бути.

«Clear search» MUST вести на `/search` без запиту, зберігаючи тип і Adult.

#### Scenario: No results
- **WHEN** відкрито `/search?query=xyzq`, а TMDB нічого не знаходить
- **THEN** відповідь має статус 200, видно «Results for “xyzq”», «Nothing found» і «Clear search»

#### Scenario: Clear from the empty result
- **WHEN** на `/search?query=xyzq&type=movie` активовано «Clear search»
- **THEN** відкрито `/search?type=movie`, поле порожнє

### Requirement: Search as you type

Після короткої паузи в наборі сторінка SHALL показувати результати нового запиту без натискання Enter і без перезавантаження. Enter MUST застосовувати запит одразу.

- Новий запит починається з першої сторінки й зберігає тип та Adult.
- Пошук запускає лише запит від 3 символів без крайніх пробілів. Поки в полі 1–2 символи, попередні результати лишаються, а під полем видно підказку.
- Запит, що після обрізання пробілів не змінився, MUST NOT запускати новий пошук.
- Порожнє поле повертає сторінку до стану без запиту.
- Кнопка «Clear search» у полі видима лише тоді, коли поле не порожнє. Вона MUST очищати поле й запит одразу та лишати фокус у полі.

Набір MUST NOT додавати записів в історію браузера.

Під час набору, очікування й появи результатів поле MUST зберігати фокус, позицію курсора й уже введений текст, навіть коли відповідь приходить довше за секунду або старіша відповідь приходить після нового набору.

#### Scenario: Typing updates the results
- **WHEN** на `/search` набрано «the» і зроблено паузу
- **THEN** адреса стає `/search?query=the`, показано результати, фокус лишається в полі

#### Scenario: Typing adds no history entries
- **WHEN** з `/movies` відкрито `/search`, набрано «the», після результатів дописано « wire», і після нових результатів натиснуто Back
- **THEN** відкрито `/movies`

#### Scenario: Typing continues during a slow response
- **WHEN** результати «the» надходять довше за секунду, а користувач тим часом дописує « wire»
- **THEN** поле весь час має фокус і містить «the wire», а після відповідей показано результати «the wire»

#### Scenario: Too short to search
- **WHEN** на `/search?query=the` у полі лишили «th»
- **THEN** результати «the» лишаються, видно підказку «Type at least 3 characters», нового запиту немає

#### Scenario: Clear button
- **WHEN** на `/search?query=the&type=tv` натиснуто «Clear search» у полі
- **THEN** поле порожнє й має фокус, адреса — `/search?type=tv`

### Requirement: Field follows the address

Поле SHALL показувати запит з адреси щоразу, коли адресу змінив не сам набір: Back, Forward, посилання, перемикач мови.

#### Scenario: Back and Forward
- **WHEN** з `/search?query=the` відкрито посилання на `/search?query=wire`, а потім натиснуто Back і Forward
- **THEN** після Back поле містить «the» і показано його результати, після Forward — «wire» і його результати

#### Scenario: Return from a card
- **WHEN** на сторінці результатів відкрито картку й натиснуто Back
- **THEN** поле, фільтри, результати й номер сторінки ті самі, що були

### Requirement: Filters during typing

Вибір типу чи Adult SHALL застосовуватися до тексту, який зараз у полі, навіть якщо пауза набору ще не минула. Обраний фільтр MUST NOT губитися через набір, а набір — через фільтр.

Adult — перемикач, за замовчуванням вимкнений. Увімкнений показує й записи для дорослих. Він MUST працювати з клавіатури, повідомляти свій стан допоміжним технологіям, зберігати запит і тип та повертати на першу сторінку. Перемикання додає запис в історію, як і вибір типу.

#### Scenario: Filter before the pause ends
- **WHEN** на `/search` набрано «the» і відразу активовано «Movies»
- **THEN** у підсумку адреса — `/search?query=the&type=movie`, показано фільми за запитом «the»

#### Scenario: Adult toggle
- **WHEN** на `/search?query=the&type=movie&page=3` увімкнено Adult
- **THEN** адреса — `/search?query=the&type=movie&adult=true`, перемикач повідомляє стан «увімкнено»

#### Scenario: Back undoes a filter
- **WHEN** на `/search?query=the` обрано «People», а потім натиснуто Back
- **THEN** відкрито `/search?query=the`, поточний фільтр «All»

### Requirement: Search page document

Назва документа SHALL бути:
- без запиту, що діє, — «Search»;
- із запитом — «Results for “the”», далі тип, якщо він не «All», і номер сторінки понад першу: «Results for “the”: Movies, page 2».

Назву доповнює шаблон сайту (spec `document-shell`). Назва MUST оновлюватися разом з результатами.

Документ з результатами пошуку MUST NOT зберігатися в CDN (spec `tmdb-data`, клас `search`).

#### Scenario: Title with filters
- **WHEN** відкрито `/search?query=the&type=movie&page=2`
- **THEN** назва документа — «Results for “the”: Movies, page 2 | Filmoteka»

#### Scenario: Title without a query
- **WHEN** відкрито `/uk/search`
- **THEN** назва документа — «Пошук | Фільмотека»

#### Scenario: Not stored by the CDN
- **WHEN** сервер віддає `/search?query=the`
- **THEN** заголовок кешування для CDN забороняє зберігання

### Requirement: Search works without JavaScript

Без JavaScript поле пошуку SHALL працювати як форма: Enter відкриває `/search` мовою сторінки із введеним запитом, поточним типом і станом Adult з форми. Фільтри типу, пагінація й «Clear search» у стані без результатів MUST бути посиланнями.

Кнопка пошуку в хедері без JavaScript MUST вести на `/search`.

#### Scenario: Submit without JavaScript
- **WHEN** з вимкненим JavaScript на `/uk/search?type=movie` введено «the» і натиснуто Enter
- **THEN** відкрито українську сторінку пошуку з фільмами за запитом «the»

#### Scenario: Header button without JavaScript
- **WHEN** з вимкненим JavaScript на `/movies` активовано кнопку пошуку
- **THEN** відкрито `/search`

### Requirement: Search popup

Кнопка пошуку в хедері SHALL відкривати модальний попап пошуку над поточною сторінкою, не змінюючи адреси. Ctrl/Cmd-клік по ній лишається звичайним відкриттям `/search` у новій вкладці.

Після відкриття фокус MUST бути в полі пошуку. Попап MUST мати доступне ім'я, утримувати фокус усередині й не давати прокручувати сторінку під ним. Закривають його кнопка «Close», Esc і клік поза вікном; фокус повертається на кнопку пошуку, якщо вона мала його перед відкриттям.

Кожне відкриття починається з порожнього поля й типу All.

На ширині від 768 px попап — вікно вгорі екрана, на меншій — на весь екран. Довгий вміст прокручується всередині, поле й таби лишаються видимими.

#### Scenario: Open with the keyboard
- **WHEN** на `/movies` кнопку пошуку активовано клавішею Enter
- **THEN** попап відкрито, фокус у порожньому полі, адреса лишається `/movies`

#### Scenario: Close with Escape
- **WHEN** у попапі набрано «the» і натиснуто Esc
- **THEN** попап закрито з першого натискання, фокус — на кнопці пошуку, адреса та сама

#### Scenario: Full screen on mobile
- **WHEN** попап відкрито у вікні 390×844
- **THEN** він займає весь екран, а таб-бару не видно

### Requirement: Trending in the popup

Поки в полі попапа менше 3 символів без крайніх пробілів, він SHALL показувати «Trending now» — до 4 записів трендів дня, посилання «See all» на сторінку трендів і підказку «Type at least 3 characters». Запиту пошуку MUST NOT бути.

Таб типу обмежує тренди цим типом, і «See all» веде на тренди того самого типу. Таби в цьому стані — без кількостей.

Тренди MUST NOT запитуватися, доки попап не відкрито.

#### Scenario: Popup before typing
- **WHEN** попап щойно відкрито
- **THEN** видно «Trending now» з 4 записами, а «See all» веде на `/trending`

#### Scenario: Trending people
- **WHEN** у порожньому попапі обрано «People»
- **THEN** показано людей із трендів дня, а «See all» веде на `/trending?type=person`

### Requirement: Search preview in the popup

Після короткої паузи в наборі попап SHALL показувати прев'ю пошуку за запитом від 3 символів, без записів для дорослих:
- таби All / Movies / TV Shows / People з кількістю знайденого кожного типу (spec `tmdb-data`, «Search preview counters»); неповна кількість — зі знаком «+»: «10,000+»;
- таб типу без результатів — неактивний;
- у All — групи Movies, TV Shows, People, до 3 записів у кожній, без порожніх груп; у табі типу — до 5 записів цього типу;
- посилання «See all results for “the”».

Перемикання табів MUST NOT робити нового запиту. Якщо обраний тип за новим запитом нічого не має, поточним стає All.

Запис — посилання на свою сторінку: картинка або заглушка, назва, тип і рік (для людини — тип і відділ), рейтинг, якщо він є. Збіг із запитом у назві MUST бути виділений незалежно від регістру.

Поки вантажиться прев'ю нового запиту, MUST лишатися попереднє. Якщо попереднього немає — індикація завантаження. Відповідь на застарілий запит MUST NOT замінювати новішу.

#### Scenario: Grouped preview
- **WHEN** у попапі набрано «the», а TMDB знаходить 250 фільмів, 40 серіалів і 0 людей
- **THEN** таби показують All 290, Movies 250, TV Shows 40, неактивний People 0; нижче — групи Movies і TV Shows, у назві «The Odyssey» виділено «The»

#### Scenario: One type
- **WHEN** у цьому прев'ю обрано «Movies»
- **THEN** показано до 5 фільмів без групи TV Shows, нового запиту немає

#### Scenario: Incomplete counter
- **WHEN** TMDB повертає для фільмів свою граничну кількість
- **THEN** таб Movies показує «10,000+»

#### Scenario: Erasing the query
- **WHEN** після прев'ю «the» поле очищено
- **THEN** одразу видно «Trending now», прев'ю «the» зникло

### Requirement: Popup without results or with a failure

Коли прев'ю нічого не знаходить, попап SHALL показувати «No results for “zorro”» і пораду, таби типів неактивні, «See all results» немає. Цей стан MUST оголошуватися допоміжним технологіям. Під порадою — «Trending instead»: до 4 записів трендів дня посиланнями на свої сторінки. Якщо трендів немає чи вони не завантажилися, цього ряду MUST NOT бути, а решта стану лишається.

Коли прев'ю чи тренди не завантажилися, попап MUST показати повідомлення про помилку й «Try again», що повторює запит. Сторінка під попапом, поле й хедер MUST працювати далі.

#### Scenario: No results in the popup
- **WHEN** у попапі набрано «zorro», а TMDB нічого не знаходить
- **THEN** видно й оголошено «No results for “zorro”», посилання «See all results» немає, а під порадою — «Trending instead» з 4 записами

#### Scenario: Preview failure
- **WHEN** запит прев'ю завершується помилкою, а потім активовано «Try again» і сервер відповідає
- **THEN** спершу видно повідомлення про помилку, потім — прев'ю; сторінка під попапом та сама

### Requirement: From the popup to the search page

Enter у полі попапа й «See all results» SHALL відкривати сторінку пошуку із запитом і типом обраного таба, без перезавантаження документа. Enter із запитом, коротшим за 3 символи, MUST NOT нікуди вести.

Попап MUST закриватися, щойно з нього почався перехід: на сторінку пошуку, запис, «See all». Після цього Back повертає на сторінку, де попап відкрили, і попап MUST бути закритий.

#### Scenario: Enter opens the search page
- **WHEN** на `/movies` у попапі набрано «the», обрано «TV Shows» і натиснуто Enter у полі
- **THEN** без перезавантаження відкрито `/search?query=the&type=tv`, попап закрито, поле сторінки містить «the»

#### Scenario: Back after opening a result
- **WHEN** на `/movies` з попапа відкрито фільм і натиснуто Back
- **THEN** відкрито `/movies`, попап закрито

#### Scenario: Popup on the search page
- **WHEN** на `/search?query=the` у попапі набрано «wire» і натиснуто Enter
- **THEN** відкрито `/search?query=wire`, поле сторінки містить «wire»
