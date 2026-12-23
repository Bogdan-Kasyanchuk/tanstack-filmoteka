# document-shell Specification

## Purpose

HTML-документ, який сервер віддає на будь-який маршрут Filmoteka: мова, базові метатеги, заголовок, закритість від пошукових систем, маніфест з іконками, шрифти й базова тема «Projector light». Усе, що сторінки отримують «за замовчуванням», ще до власного вмісту.

## Requirements

### Requirement: Server-rendered document

Сервер SHALL віддавати на кожен маршрут повний HTML-документ, відрендерений на сервері: з `<!DOCTYPE html>`, атрибутом `lang` на `<html>`, `<meta charset="utf-8">` і `<meta name="viewport" content="width=device-width, initial-scale=1">`. Видимий вміст сторінки MUST бути в HTML відповіді сервера, а не з'являтися лише після виконання JavaScript.

Атрибут `lang` MUST дорівнювати мові сторінки з її адреси (`en` або `uk`, див. spec `i18n`). Це стосується й документів «не знайдено» та помилки.

#### Scenario: Home page is server-rendered
- **WHEN** клієнт запитує `/` з вимкненим JavaScript
- **THEN** відповідь має статус 200, `<html lang="en">`, обидва метатеги й видимий текст головної сторінки

#### Scenario: Ukrainian page is server-rendered
- **WHEN** клієнт запитує `/uk` з вимкненим JavaScript
- **THEN** відповідь має статус 200, `<html lang="uk">` і видимий текст головної сторінки українською

#### Scenario: Not-found document keeps the page language
- **WHEN** відкрито неіснуючу адресу `/uk/this-page-does-not-exist`
- **THEN** документ має `<html lang="uk">`

### Requirement: Title template

Заголовок документа SHALL мати вигляд `<назва сторінки> | <назва сайту>`. Сторінка без власної назви MUST мати заголовок `<назва сайту>`.

Назва сайту — мовою сторінки: `Filmoteka` англійською, `Фільмотека` українською. Та сама назва MUST бути в `og:title` і `og:site_name`. Знак і назва в хедері та футері (лого) не залежать від мови і лишаються `Filmoteka`.

#### Scenario: Page without its own title
- **WHEN** відкрито `/`
- **THEN** `<title>` дорівнює `Filmoteka`

#### Scenario: Page with its own title
- **WHEN** відкрито сторінку, яка задає назву «Movies»
- **THEN** `<title>` дорівнює `Movies | Filmoteka`

#### Scenario: Ukrainian site name
- **WHEN** відкрито `/uk/movies?type=popular`
- **THEN** `<title>` і `og:title` дорівнюють `Фільми: Популярні | Фільмотека`, `og:site_name` — `Фільмотека`, а лого в хедері — `Filmoteka`

### Requirement: Closed from search indexing

Сайт MUST бути закритим від індексації: кожен документ містить `<meta name="robots" content="noindex, nofollow">`, а `/robots.txt` забороняє обхід усім агентам.

#### Scenario: Robots meta on every page
- **WHEN** відкрито будь-який маршрут, зокрема неіснуючий
- **THEN** у `<head>` є `<meta name="robots" content="noindex, nofollow">`

#### Scenario: robots.txt
- **WHEN** запитано `/robots.txt`
- **THEN** відповідь 200 з `User-agent: *` і `Disallow: /`

### Requirement: Link preview

Кожен документ SHALL містити Open Graph і Twitter-теги для прев'ю посилань:
- `og:title`;
- `og:type` = `website`;
- `og:image` (1200×630, не більше 200 KB, абсолютний URL на основі адреси застосунку);
- `og:url` — абсолютна публічна адреса поточної сторінки на домені застосунку, з мовним префіксом і search params, без `#фрагмента`;
- `og:locale` — `en_US` для англійської сторінки, `uk_UA` для української;
- `twitter:card` = `summary_large_image`.

Після переходу між сторінками в браузері `og:url` MUST відповідати новій сторінці.

#### Scenario: Default preview image
- **WHEN** відкрито `/`
- **THEN** `og:image` вказує на абсолютний URL `/og.jpg` на домені застосунку, а `twitter:card` дорівнює `summary_large_image`

#### Scenario: Preview URL of a Ukrainian page
- **WHEN** відкрито `/uk?page=2`
- **THEN** `og:url` дорівнює `<адреса застосунку>/uk?page=2`, а `og:locale` — `uk_UA`

#### Scenario: Preview URL of an English page
- **WHEN** відкрито `/`
- **THEN** `og:url` дорівнює `<адреса застосунку>/`, а `og:locale` — `en_US`

#### Scenario: Preview URL follows client navigation
- **WHEN** у браузері виконано перехід з `/uk` на іншу сторінку застосунку без перезавантаження
- **THEN** у `<head>` рівно один `og:url`, і він дорівнює публічній адресі нової сторінки з префіксом `/uk`

#### Scenario: Preview image is light
- **WHEN** запитано картинку прев'ю за замовчуванням
- **THEN** відповідь — JPEG 1200×630, не більший за 200 KB

### Requirement: Web app manifest and icons

Документ SHALL посилатися на маніфест застосунку з назвою «Filmoteka», короткою назвою «Films», режимом `standalone`, іконками 192 і 512 та кольорами теми, що збігаються з фоном «Projector light» (`#0b0b0f`). Також MUST бути favicon і apple-touch-іконка.

#### Scenario: Manifest is reachable
- **WHEN** запитано посилання маніфесту з `<head>`
- **THEN** відповідь 200 з JSON, де `name` = `Filmoteka`, `display` = `standalone`, `theme_color` = `#0b0b0f`

### Requirement: Base theme and self-hosted fonts

Документ SHALL відображатися в темі «Projector light»: фон `#0b0b0f`, основний текст `#f4f4f6`, текст інтерфейсу — Manrope, заголовки — Fira Sans Extra Condensed. Обидва шрифти покривають латиницю й кирилицю. Шрифти MUST віддаватися з власного домену застосунку, без запитів до сторонніх сервісів шрифтів.

#### Scenario: Fonts load from own origin
- **WHEN** завантажено `/` і перехоплено всі мережеві запити
- **THEN** жоден запит не йде на `fonts.googleapis.com` чи `fonts.gstatic.com`, а обчислена `font-family` тексту `<body>` починається з Manrope

#### Scenario: Cyrillic renders in brand fonts
- **WHEN** на сторінці є заголовок і текст українською
- **THEN** заголовок відображається Fira Sans Extra Condensed, текст — Manrope, без підміни на системний шрифт

### Requirement: Server secrets stay on the server

Ключ TMDB та інші серверні секрети MUST NOT потрапляти в жоден ресурс, який отримує браузер (HTML, JS, CSS, source maps). Сервер MUST відмовлятися стартувати, якщо обов'язкової змінної оточення немає або вона некоректна, і в помилці назвати цю змінну.

#### Scenario: Key absent from client assets
- **WHEN** виконано продакшн-збірку з тестовим значенням ключа
- **THEN** це значення не трапляється в жодному файлі клієнтської частини збірки

#### Scenario: Missing environment variable
- **WHEN** сервер запускається без `TMDB_API_KEY`
- **THEN** запуск завершується помилкою, що називає `TMDB_API_KEY`
