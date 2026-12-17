# similar-page Specification

## Purpose

Сторінки схожих фільмів і серіалів Filmoteka: адреса й пагінація, картка тайтлу, до якого підібрано схожі, сітка карток, 404 на неіснуючу сторінку, документ і кеш, а також робота без JavaScript.

## Requirements

### Requirement: Similar addresses

Сторінка схожих фільмів SHALL бути за адресою `/movies/<id>/similar`, схожих серіалів — `/tv-shows/<id>/similar`, українською — з префіксом `/uk`. `<id>` — той самий id, що й у сторінки деталей (spec `media-details-page`, «Details addresses»).

Номер сторінки задає search param `page` — ціле від 1 до 500, за замовчуванням 1. Посилання застосунку MUST NOT писати в адресу `page=1`: перша сторінка має одну адресу. Явне `?page=1` MUST показувати той самий вміст, що й адреса без нього. Search params, яких сторінка не знає, MUST ігноруватися.

#### Scenario: First page of similar movies
- **WHEN** відкрито `/movies/550/similar`
- **THEN** показано першу сторінку фільмів, схожих на «Fight Club»

#### Scenario: Ukrainian similar TV, second page
- **WHEN** відкрито `/uk/tv-shows/1396/similar?page=2`
- **THEN** показано другу сторінку серіалів, схожих на «Пуститися берега», українською

#### Scenario: Explicit first page
- **WHEN** відкрито `/movies/550/similar?page=1`
- **THEN** показано той самий вміст, що й на `/movies/550/similar`

### Requirement: Similar page not found

Сторінка схожих SHALL показувати сторінку «не знайдено» (spec `app-shell`) з HTTP-статусом 404, коли:
- `<id>` невалідний (`abc`, `0`, `0550`) або такого тайтлу немає в TMDB;
- `page` не ціле число від 1 до 500 (`?page=abc`, `?page=0`, `?page=501`);
- `page` більша за кількість сторінок схожих цього тайтлу;
- у тайтлу немає жодного схожого. Умова та сама, за якою сторінка деталей не показує кнопку Similar.

Сторінка MUST NOT показувати замість цього порожню сітку, чужі дані чи сторінку помилки. Те саме MUST відбуватися при переході в браузері без перезавантаження.

#### Scenario: Invalid id
- **WHEN** відкрито `/movies/abc/similar`
- **THEN** відповідь має статус 404 і показує сторінку «не знайдено»

#### Scenario: Unknown title
- **WHEN** відкрито `/tv-shows/999999999/similar`, якого тайтлу немає в TMDB
- **THEN** відповідь має статус 404

#### Scenario: Malformed page
- **WHEN** відкрито `/movies/550/similar?page=abc`
- **THEN** відповідь має статус 404

#### Scenario: Page beyond the last
- **WHEN** відкрито сторінку схожих з `page`, більшою за кількість їхніх сторінок (схожих 12 сторінок, відкрито `?page=13`)
- **THEN** відповідь має статус 404

#### Scenario: Title without similar
- **WHEN** відкрито адресу схожих тайтлу, для якого TMDB не має жодного схожого
- **THEN** відповідь має статус 404, сітки немає

### Requirement: Similar page content

Сторінка SHALL складатися з таких частин, згори донизу:
1. крихти «<розділ> / <назва тайтлу> / Similar»: розділ (Movies чи TV Shows) веде на список розділу, назва — на сторінку деталей тайтлу;
2. картка поточного тайтлу;
3. заголовок першого рівня «Similar movies» чи «Similar TV shows»;
4. сітка карток схожих тайтлів того ж типу: фільми — на сторінці фільму, серіали — на сторінці серіалу;
5. пагінація, якщо сторінок більше однієї. Вона веде на адреси цієї ж сторінки схожих, а на першу — без `page`.

**Картка поточного тайтлу** SHALL бути одним посиланням на сторінку деталей тайтлу. У ній:
- постер;
- назва тайтлу;
- бейджі: тип («Movie» / «TV show»), рік, 18+ (лише для дорослого вмісту) і рейтинг;
- жанри через « • »;
- підпис дії: «Back to movie» для фільму, «Back to show» для серіалу.

Фон картки — розмитий бекдроп тайтлу. Він декоративний і MUST NOT мати доступного імені. Невідомий рік, рейтинг, жанри, постер чи бекдроп MUST NOT давати порожніх елементів.

Пункт розділу (Movies чи TV Shows) у меню й таб-барі SHALL позначатися поточним. Усі тексти, дати й числа — мовою адреси.

#### Scenario: Movie similar layout
- **WHEN** відкрито `/movies/550/similar`
- **THEN** крихти — «Movies / Fight Club / Similar», далі картка «Fight Club» з бейджами «Movie» і «1999» і підписом «Back to movie», h1 «Similar movies», сітка фільмів і пагінація

#### Scenario: Title card leads back
- **WHEN** на `/uk/tv-shows/1396/similar` активовано картку тайтлу
- **THEN** відкривається `/uk/tv-shows/1396`

#### Scenario: Pagination keeps the address
- **WHEN** на `/movies/550/similar?page=3` активовано посилання на сторінку 1
- **THEN** відкривається `/movies/550/similar`

#### Scenario: Section is current
- **WHEN** відкрито `/tv-shows/1396/similar`
- **THEN** пункт «TV Shows» у меню позначений поточним

### Requirement: Similar document

Заголовок документа SHALL мати вигляд «Similar movies: <назва>» чи «Similar TV shows: <назва>», а для сторінки понад першу — ще й «, page N». Шаблон назви сайту — за spec `document-shell` («Title template»). Опис — «Similar movies to <назва>.» чи «Similar TV shows to <назва>.», мовою сторінки. Заголовок MUST змінюватися при переході між сторінками схожих у браузері.

Документ сторінки схожих MUST кешуватися на CDN класом `details` (spec `tmdb-data`): усі його дані — цього класу.

#### Scenario: Title with page
- **WHEN** відкрито `/movies/550/similar?page=2`
- **THEN** `<title>` — «Similar movies: Fight Club, page 2 | Filmoteka»

#### Scenario: Ukrainian title
- **WHEN** відкрито `/uk/movies/550/similar`
- **THEN** `<title>` — «Схожі фільми: Бійцівський клуб | Фільмотека»

#### Scenario: Similar document cache header
- **WHEN** сервер віддає `/movies/550/similar`
- **THEN** CDN-заголовок відповіді дозволяє кешувати її одну добу

### Requirement: Similar shares title data with details

Дані тайтлу на сторінці схожих SHALL бути тим самим записом кешу, що й на сторінці деталей цього тайтлу тією ж мовою. Перехід зі сторінки деталей на сторінку схожих і назад MUST NOT запитувати деталі тайтлу вдруге, поки дані свіжі. Відкриття сторінки схожих за адресою MUST отримувати деталі й схожі паралельно, а не по черзі.

#### Scenario: From details to similar
- **WHEN** на `/movies/550` активовано «Similar movies»
- **THEN** браузер запитує лише схожі фільми, без повторного запиту деталей «Fight Club»

#### Scenario: Back to details
- **WHEN** з `/movies/550/similar` активовано картку тайтлу
- **THEN** сторінка деталей показана без нового запиту деталей

### Requirement: Similar renders on the server and without JavaScript

Сервер SHALL віддавати документ, у якому вже є крихти, картка тайтлу, h1, усі картки сторінки й пагінація. Жодна частина MUST NOT дотягуватися окремим запитом браузера після відкриття, і на місці даних MUST NOT бути скелетона.

Без JavaScript картка тайтлу, картки сітки й пагінація MUST бути посиланнями, що ведуть на відповідні адреси.

#### Scenario: No-JS pagination
- **WHEN** `/movies/550/similar` відкрито з вимкненим JavaScript і активовано сторінку 2
- **THEN** відкривається `/movies/550/similar?page=2` з другою сторінкою схожих фільмів
