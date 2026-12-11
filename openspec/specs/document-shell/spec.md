# document-shell Specification

## Purpose

HTML-документ, який сервер віддає на будь-який маршрут Filmoteka: мова, базові метатеги, заголовок, закритість від пошукових систем, маніфест з іконками, шрифти й базова тема «Projector light». Усе, що сторінки отримують «за замовчуванням», ще до власного вмісту.

## Requirements

### Requirement: Server-rendered document

Сервер SHALL віддавати на кожен маршрут повний HTML-документ, відрендерений на сервері: з `<!DOCTYPE html>`, атрибутом `lang` на `<html>`, `<meta charset="utf-8">` і `<meta name="viewport" content="width=device-width, initial-scale=1">`. Видимий вміст сторінки MUST бути в HTML відповіді сервера, а не з'являтися лише після виконання JavaScript.

#### Scenario: Home page is server-rendered
- **WHEN** клієнт запитує `/` з вимкненим JavaScript
- **THEN** відповідь має статус 200, `<html lang="en">`, обидва метатеги й видимий текст головної сторінки

### Requirement: Title template

Заголовок документа SHALL мати вигляд `<назва сторінки> | Filmoteka`. Сторінка без власної назви MUST мати заголовок `Filmoteka`.

#### Scenario: Page without its own title
- **WHEN** відкрито `/`
- **THEN** `<title>` дорівнює `Filmoteka`

#### Scenario: Page with its own title
- **WHEN** відкрито сторінку, яка задає назву «Movies»
- **THEN** `<title>` дорівнює `Movies | Filmoteka`

### Requirement: Closed from search indexing

Сайт MUST бути закритим від індексації: кожен документ містить `<meta name="robots" content="noindex, nofollow">`, а `/robots.txt` забороняє обхід усім агентам.

#### Scenario: Robots meta on every page
- **WHEN** відкрито будь-який маршрут, зокрема неіснуючий
- **THEN** у `<head>` є `<meta name="robots" content="noindex, nofollow">`

#### Scenario: robots.txt
- **WHEN** запитано `/robots.txt`
- **THEN** відповідь 200 з `User-agent: *` і `Disallow: /`

### Requirement: Link preview

Кожен документ SHALL містити Open Graph і Twitter-теги для прев'ю посилань: `og:title`, `og:type` = `website`, `og:image` (1200×630, абсолютний URL на основі адреси застосунку) і `twitter:card` = `summary_large_image`.

#### Scenario: Default preview image
- **WHEN** відкрито `/`
- **THEN** `og:image` вказує на абсолютний URL `/og.png` на домені застосунку, а `twitter:card` дорівнює `summary_large_image`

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
