## MODIFIED Requirements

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

### Requirement: Link preview

Кожен документ SHALL містити Open Graph і Twitter-теги для прев'ю посилань:
- `og:title`;
- `og:type` = `website`;
- `og:image` (1200×630, абсолютний URL на основі адреси застосунку);
- `og:url` — абсолютна публічна адреса поточної сторінки на домені застосунку, з мовним префіксом і search params, без `#фрагмента`;
- `og:locale` — `en_US` для англійської сторінки, `uk_UA` для української;
- `twitter:card` = `summary_large_image`.

Після переходу між сторінками в браузері `og:url` MUST відповідати новій сторінці.

#### Scenario: Default preview image
- **WHEN** відкрито `/`
- **THEN** `og:image` вказує на абсолютний URL `/og.png` на домені застосунку, а `twitter:card` дорівнює `summary_large_image`

#### Scenario: Preview URL of a Ukrainian page
- **WHEN** відкрито `/uk?page=2`
- **THEN** `og:url` дорівнює `<адреса застосунку>/uk?page=2`, а `og:locale` — `uk_UA`

#### Scenario: Preview URL of an English page
- **WHEN** відкрито `/`
- **THEN** `og:url` дорівнює `<адреса застосунку>/`, а `og:locale` — `en_US`

#### Scenario: Preview URL follows client navigation
- **WHEN** у браузері виконано перехід з `/uk` на іншу сторінку застосунку без перезавантаження
- **THEN** у `<head>` рівно один `og:url`, і він дорівнює публічній адресі нової сторінки з префіксом `/uk`
