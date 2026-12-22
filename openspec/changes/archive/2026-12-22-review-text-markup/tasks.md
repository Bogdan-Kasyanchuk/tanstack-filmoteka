## 1. Розбір тексту

- [x] 1.1 🤖 Червоні тести `src/tmdb/schemas/reviewText.test.ts` (D7; spec tmdb-data «Review text without markup»): кожен рядок таблиці й кожен сценарій зі spec; винятки (`f**k … s**t`, `***½`, `****`, `_a_b_`, `<3`, непарний `**`, `[a](b)` з `_` в адресі, `<spoiler>`); переноси `\r\n`, кілька порожніх рядків, виділення через один перенос і через порожній рядок; лінійність (D5). Перевірка — `yarn vitest run src/tmdb/schemas/reviewText.test.ts` падає лише через відсутній модуль.
- [x] 1.2 🤖 `src/tmdb/schemas/reviewText.ts` — `TextRun` і `parseReviewText` (D3–D5). Перевірка — `yarn vitest run src/tmdb/schemas/reviewText.test.ts` зелений.

## 2. Дані й картка

- [x] 2.1 🤖 `review.transform`: `content: parseReviewText(raw.content)` (D1); `visibleReviews` — `content.length > 0` (D6). Тести:
  - `media.test.ts`: у фікстурі `movie-550` текст r96sk має курсивний фрагмент «'Fight Club'», Wuchak починається з жирного курсивного; жоден фрагмент сторінки не містить `<em>` і `**`;
  - `visibleReviews.test.ts`: порожній відгук — `content: []`.

  Перевірка — `yarn vitest run src/tmdb src/components/details/visibleReviews.test.ts` зелений.
- [x] 2.2 🤖 `ExpandableText`: `children: ReactNode`; `ReviewCard` показує фрагменти через `<strong>` / `<em>` (D6; spec media-details-page «Reviews»). `Reviews.test.tsx`: `rawPage` збирає `content` назад у рядок, порожні відгуки — `[]`; нові тести — `emphasis` і `strong` у картках r96sk і Wuchak, посилань у тексті немає. Перевірка — `yarn vitest run src/components/details src/components/ui/ExpandableText.test.tsx` зелений, наявні тести `ExpandableText` без змін.

## 3. Перевірка й документи

- [x] 3.1 🤖 e2e у `tests/e2e/details.spec.ts` (D7): `/movies/550` і `/uk/movies/550` — курсив «'Fight Club'», жирний перший рядок Wuchak, у HTML відповіді немає `<em>` екранованого й у даних гідратації. Перед запуском dev-сервер користувача має бути зупинений. Перевірка — `yarn test:e2e details` зелений, крім падінь, що є й на `develop`.
- [x] 3.2 🤖 Подивитися секцію Reviews `/movies/550` у браузері на 1440 і 390: виділення видно, обрізання до 6 рядків і «Read more» працюють. Перевірка — скриншоти показані користувачу.
- [x] 3.3 🤖 Документи: `.claude/rules/page-details.md` — рядок про `content` як `TextRun[]` і `parseReviewText`; `migration-master-plan.md` — 5.6 ✅ з датою. Перевірка — `grep -n 'parseReviewText' .claude/rules/page-details.md` і рядок 5.6 з ✅.
- [x] 3.4 🤖 Фінал. Перевірка — `yarn check` і `yarn specs:check` зелені, `openspec validate review-text-markup --strict` без помилок.
