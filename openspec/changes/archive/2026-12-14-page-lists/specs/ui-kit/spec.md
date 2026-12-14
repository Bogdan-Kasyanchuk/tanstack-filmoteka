## ADDED Requirements

### Requirement: Filter tabs

Фільтр списку SHALL бути групою посилань з доступним ім'ям поточною мовою. Кожне посилання задає значення одного search param сторінки.

Адреса посилання:
- та сама сторінка з новим значенням свого search param;
- значення за замовчуванням MUST NOT потрапляти в адресу: посилання на нього прибирає параметр;
- `page` MUST прибиратися: фільтр завжди веде на першу сторінку;
- решта search params MUST лишатися незмінними;
- мовний префікс зберігається.

Посилання поточного значення MUST бути позначене (`aria-current`) і візуально виділене. Поточне значення визначається за search param сторінки, разом зі значенням за замовчуванням, коли параметра в адресі немає.

Фільтр MUST працювати без JavaScript. Після переходу фільтром кнопка Back повертає попередній фільтр.

Вигляд:
- на ширині від 768 px — сегменти в спільній «пігулці», група переноситься на новий рядок, якщо не вміщується;
- на меншій ширині — чипи в один рядок з горизонтальною прокруткою; краї рядка затухають;
- фокус з клавіатури — видима обводка.

#### Scenario: Switching resets the page
- **WHEN** на `/movies?type=popular&page=3` активовано фільтр «Top rated»
- **THEN** відкривається `/movies?type=top_rated`

#### Scenario: Default value has no parameter
- **WHEN** на `/uk/movies?type=popular` показано фільтр «Зараз у прокаті»
- **THEN** він веде на `/uk/movies`

#### Scenario: Other filters are kept
- **WHEN** на `/trending?time=week&page=2` активовано тип «People»
- **THEN** відкривається `/trending?time=week&type=person`

#### Scenario: Current value without a parameter
- **WHEN** відкрито `/tv-shows`
- **THEN** фільтр «Airing today» має `aria-current`, інші — ні

#### Scenario: Back returns the previous filter
- **WHEN** на `/movies` активовано «Popular», а потім натиснуто Back
- **THEN** відкрито `/movies`, поточний фільтр «Now playing», показано його список

#### Scenario: Chips scroll on mobile
- **WHEN** фільтр трендів показано у вікні 390
- **THEN** кожна група — один рядок чипів, що прокручується горизонтально, без переносу
