## MODIFIED Requirements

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
