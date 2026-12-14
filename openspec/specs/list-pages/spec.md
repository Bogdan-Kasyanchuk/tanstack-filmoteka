# list-pages Specification

## Purpose

Сторінки списків Filmoteka — Movies, TV Shows, People і Trending: який список показує адреса, що буває з невалідною адресою, з чого складається сторінка і як вона називається в документі.

## Requirements

### Requirement: List addresses

Застосунок SHALL мати чотири сторінки списків. Список і сторінка задаються search params:

| Сторінка | Адреса | Search params | За замовчуванням |
|---|---|---|---|
| Movies | `/movies` | `type`: `now_playing`, `popular`, `top_rated`, `upcoming`; `page` | `now_playing`, 1 |
| TV Shows | `/tv-shows` | `type`: `airing_today`, `on_the_air`, `popular`, `top_rated`; `page` | `airing_today`, 1 |
| People | `/people` | `page` | 1 |
| Trending | `/trending` | `time`: `day`, `week`; `type`: `all`, `movie`, `tv`, `person`; `page` | `day`, `all`, 1 |

`page` — ціле від 1 до 500.

Адреса без параметра MUST показувати значення за замовчуванням. Посилання застосунку MUST NOT писати в адресу значення за замовчуванням і `page=1`: кожен список має одну адресу своєї першої сторінки. Явно вказане значення за замовчуванням (`?type=now_playing`, `?page=1`) MUST показувати той самий вміст, що й адреса без нього.

Search params, яких сторінка не знає, MUST ігноруватися. Мовний префікс працює за spec `i18n`: `/uk/movies?type=popular`.

#### Scenario: Default movie list
- **WHEN** відкрито `/movies`
- **THEN** показано фільми зі списку «Now playing», сторінку 1

#### Scenario: Chosen list and page
- **WHEN** відкрито `/uk/tv-shows?type=top_rated&page=2`
- **THEN** показано другу сторінку серіалів з найвищим рейтингом українською

#### Scenario: Trending defaults
- **WHEN** відкрито `/trending`
- **THEN** показано змішаний список трендів за сьогодні: фільми, серіали й люди

#### Scenario: Unknown parameter is ignored
- **WHEN** відкрито `/people?type=popular`
- **THEN** показано першу сторінку популярних людей, як на `/people`

### Requirement: Invalid list address is not found

Сторінка списку SHALL показувати сторінку «не знайдено» (spec `app-shell`) з HTTP-статусом 404, коли:
- значення search param не входить до переліку з вимоги «List addresses» (`?type=550`, `?type=550/similar`, `?time=month`);
- `page` не ціле число від 1 до 500 (`?page=abc`, `?page=0`, `?page=1.5`, `?page=501`);
- `page` більша за кількість сторінок цього списку.

Сторінка MUST NOT показувати замість цього інший список, чужі дані чи сторінку помилки. Те саме MUST відбуватися при переході в браузері без перезавантаження.

#### Scenario: Unknown movie list
- **WHEN** відкрито `/movies?type=550`
- **THEN** відповідь має статус 404 і показує сторінку «не знайдено»

#### Scenario: Unknown period
- **WHEN** відкрито `/uk/trending?time=month`
- **THEN** відповідь має статус 404, сторінка «не знайдено» українською

#### Scenario: Malformed page
- **WHEN** відкрито `/people?page=abc`
- **THEN** відповідь має статус 404

#### Scenario: Page beyond the last
- **WHEN** відкрито `/tv-shows?page=400`, а список має 12 сторінок
- **THEN** відповідь має статус 404

### Requirement: List page content

Сторінка списку SHALL складатися, згори вниз, з:
- заголовка сторінки (spec `ui-kit`, «Page heading»): крихти «Home / <розділ>», h1 з назвою розділу, підзаголовок;
- фільтрів (spec `ui-kit`, «Filter tabs»), якщо сторінка їх має;
- сітки карток (spec `ui-kit`, «Card grid»): записи поточної сторінки списку, до 20;
- пагінації (spec `ui-kit`, «Pagination»).

| Сторінка | h1 | Фільтри | Картки |
|---|---|---|---|
| Movies | Movies | Now playing / Popular / Top rated / Upcoming | медіа-картки |
| TV Shows | TV Shows | Airing today / On the air / Popular / Top rated | медіа-картки |
| People | People | — | картки людей |
| Trending | Trending | період Today / This week і тип All / Movies / TV Shows / People | картка свого типу на кожен запис (spec `ui-kit`, «Mixed lists») |

Підзаголовок MUST описувати поточний список:

| Список | Підзаголовок (en) |
|---|---|
| Movies `now_playing` | Movies that are currently in theatres |
| Movies `popular` | Popular movies |
| Movies `top_rated` | Movies with a top rating |
| Movies `upcoming` | Movies that are being released soon |
| TV `airing_today` | TV Shows airing today |
| TV `on_the_air` | TV Shows that air in the next 7 days |
| TV `popular` | Popular TV Shows |
| TV `top_rated` | TV Shows with a top rating |
| People | Actors, film crew members of films and tv shows. |
| Trending `day` | Trending today movies, tv shows, actors and film crew members of films and tv shows. |
| Trending `week` | Trending this week movies, tv shows, actors and film crew members of films and tv shows. |

Усі тексти MUST бути мовою сторінки. Картинки першого ряду сітки MUST вантажитися одразу, решта — ліниво.

Пункту Trending у меню й таб-барі немає. На сторінці Trending жоден пункт навігації MUST NOT бути поточним.

#### Scenario: Movies page
- **WHEN** відкрито `/movies?type=upcoming`
- **THEN** крихти «Home / Movies», h1 «Movies», підзаголовок «Movies that are being released soon», фільтр «Upcoming» поточний, сітка з 20 медіа-карток і пагінація

#### Scenario: Ukrainian TV page
- **WHEN** відкрито `/uk/tv-shows`
- **THEN** h1 «Телешоу», підзаголовок «Телешоу в ефірі сьогодні», поточний фільтр «В ефірі сьогодні»

#### Scenario: People page has no filters
- **WHEN** відкрито `/people`
- **THEN** сітка карток людей з «Person · <відділ>» і пагінація, фільтрів немає

#### Scenario: Mixed trending cards
- **WHEN** у списку трендів є фільм, серіал і людина, а фільм і серіал мають однаковий числовий id
- **THEN** це три окремі картки, кожна веде на сторінку свого типу

#### Scenario: Trending is not a navigation section
- **WHEN** відкрито `/trending`
- **THEN** жоден пункт меню чи таб-бару не має `aria-current`

### Requirement: List document title and description

Заголовок документа сторінки списку SHALL називати розділ і поточний список, а для сторінки понад першу — ще й номер сторінки. Шаблон `… | Filmoteka` — за spec `document-shell`.

| Адреса | `<title>` |
|---|---|
| `/movies` | Movies: Now playing \| Filmoteka |
| `/movies?type=top_rated&page=2` | Movies: Top rated, page 2 \| Filmoteka |
| `/uk/tv-shows?type=popular` | Телешоу: Популярні \| Filmoteka |
| `/people?page=3` | People, page 3 \| Filmoteka |
| `/trending?time=week&type=person` | Trending: This week, People \| Filmoteka |

Опис документа (`<meta name="description">`) MUST дорівнювати підзаголовку поточного списку. Після переходу між списками в браузері заголовок і опис MUST відповідати новому списку.

#### Scenario: Title of a filtered page
- **WHEN** відкрито `/movies?type=top_rated&page=2`
- **THEN** `<title>` дорівнює «Movies: Top rated, page 2 | Filmoteka», а опис — «Movies with a top rating»

#### Scenario: Title follows a filter switch
- **WHEN** на `/movies` користувач активує фільтр «Popular»
- **THEN** `<title>` стає «Movies: Popular | Filmoteka»

### Requirement: Lists work without JavaScript

Сторінка списку SHALL віддаватися сервером з усім вмістом: карткою кожного запису, фільтрами й пагінацією. Фільтри й пагінація MUST бути посиланнями, що ведуть на відповідні адреси без JavaScript.

#### Scenario: Filters without JavaScript
- **WHEN** `/tv-shows` відкрито з вимкненим JavaScript і активовано фільтр «Popular»
- **THEN** відкривається `/tv-shows?type=popular` з популярними серіалами

### Requirement: List data is shared and cached as a list

Дані сторінки списку SHALL мати клас свіжості `list` (spec `tmdb-data`). Документ сторінки списку MUST кешуватися на CDN не довше 1 години.

Той самий список з тими самими параметрами й мовою MUST бути одним записом кешу, хоч би яка сторінка застосунку його запитала: перехід на `/trending` після головної, що вже показала тренди за сьогодні, MUST NOT запитувати їх удруге, поки дані свіжі.

#### Scenario: List document cache header
- **WHEN** сервер віддає `/movies?type=popular`
- **THEN** CDN-заголовок відповіді дозволяє кешувати її 1 годину

#### Scenario: Revisit uses the cache
- **WHEN** користувач відкрив `/movies?type=popular`, перейшов на `/movies` і повернувся кнопкою Back
- **THEN** популярні фільми показані без нового запиту до сервера
