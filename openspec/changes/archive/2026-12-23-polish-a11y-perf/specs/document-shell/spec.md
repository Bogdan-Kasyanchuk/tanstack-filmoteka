## MODIFIED Requirements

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
