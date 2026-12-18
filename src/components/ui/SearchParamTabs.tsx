import { Link } from '@tanstack/react-router';

import { TAB, TAB_GROUP } from './tabClasses';

// Фільтр списку (spec ui-kit «Filter tabs»; page-lists, D7): група посилань,
// кожне задає одне значення свого search param.
//
// - Посилання, а не кнопки (відхилення 1 від дошок): працює без JS, має
//   справжню адресу, Back/Forward повертає попередній фільтр.
// - Адреса — «від поточної»: інші search params лишаються, `page` іде
//   (фільтр веде на першу сторінку). Значення за замовчуванням з адреси
//   прибирає `stripSearchParams` роуту (D2), тож дефолтів компонент не знає.
// - Поточний пункт — за пропом `value` (роут передає валідований search,
//   разом зі значенням за замовчуванням), а не за активністю `<Link>`:
//   `/movies` і `/movies?type=now_playing` для роутера різні адреси, а
//   часткове порівняння search зробило б поточними кілька пунктів.
//   `<Link>` ставить `aria-current` сам, коли активний, і пропом цього не
//   перебити. `exact: true` звужує його активність до точно поточної адреси —
//   а таке посилання завжди і є поточним значенням, тож позначки не розходяться.
// - Вигляд — `tabClasses.ts`, спільний з `CountTabs`.

export type SearchParamTab = {
    value: string,
    label: string
};

type Props = {
    // доступне ім'я групи
    label: string,
    param: string,
    value: string,
    options: readonly SearchParamTab[]
};

export default function SearchParamTabs(props: Props) {
    return (
        <div
            role="group"
            aria-label={ props.label }
            className={ TAB_GROUP }
        >
            { props.options.map(option => (
                <Link
                    key={ option.value }
                    to="."
                    search={ (prev: Record<string, unknown>) => ({ ...prev, [ props.param ]: option.value, page: undefined }) }
                    activeOptions={ { exact: true } }
                    aria-current={ option.value === props.value ? 'page' : undefined }
                    className={ TAB }
                >
                    { option.label }
                </Link>
            )) }
        </div>
    );
}
