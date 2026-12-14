import { Link } from '@tanstack/react-router';

import cn from '@/lib/cn';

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
// - Одна розмітка, вигляд перемикає CSS: база — чипи mobile в рядку з
//   прокруткою на всю ширину екрана (`-mx-5 px-5` — поверх падінгів
//   контейнера), від `md` — сегменти в «пігулці» `panel`.
//   Неактивний колір — `text-text/75` (відхилення 2 від дошок).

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
            className={
                cn([
                    '-mx-5 flex gap-2 overflow-x-auto px-5 scrollbar-none edge-fade',
                    'md:mx-0 md:inline-flex md:flex-wrap md:gap-0 md:overflow-visible md:rounded-full md:border md:border-white/6 md:bg-panel md:p-1 md:mask-none'
                ])
            }
        >
            { props.options.map(option => (
                <Link
                    key={ option.value }
                    to="."
                    search={ (prev: Record<string, unknown>) => ({ ...prev, [ props.param ]: option.value, page: undefined }) }
                    activeOptions={ { exact: true } }
                    aria-current={ option.value === props.value ? 'page' : undefined }
                    className={
                        cn([
                            'flex h-10 shrink-0 items-center rounded-full border border-white/10 px-4 text-14 font-semibold whitespace-nowrap text-text/75 transition hover:border-white/20 hover:bg-white/8 hover:text-white aria-[current=page]:border-white aria-[current=page]:bg-white aria-[current=page]:text-bg',
                            'md:h-auto md:min-h-10 md:border-0 md:py-2 md:hover:bg-transparent md:aria-[current=page]:bg-white'
                        ])
                    }
                >
                    { option.label }
                </Link>
            )) }
        </div>
    );
}
