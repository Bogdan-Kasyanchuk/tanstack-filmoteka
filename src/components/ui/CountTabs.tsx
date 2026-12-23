import cn from '@/lib/cn';

import { TAB, TAB_GROUP } from './tabClasses';

// Фільтр-кнопки з кількістю (зміна search, D7) — таби попапа пошуку. Вигляд той
// самий, що в `SearchParamTabs`, але вибір — стан власника, а не адреса, тож це
// кнопки з `aria-pressed`.

export type CountTab<TValue extends string> = {
    value: TValue,
    label: string,
    // уже відформатована: «250», «10,000+»
    count?: string,
    disabled?: boolean
};

type Props<TValue extends string> = {
    // доступне ім'я групи
    label: string,
    value: TValue,
    options: readonly CountTab<TValue>[],
    onSelect: (value: TValue) => void
};

const COUNT = 'ml-1 text-12 font-bold text-muted group-disabled:text-dim group-aria-pressed:text-bg/65';

export default function CountTabs<TValue extends string>(props: Props<TValue>) {
    return (
        <div
            role="group"
            aria-label={ props.label }
            className={ TAB_GROUP }
        >
            { props.options.map(option => (
                <button
                    key={ option.value }
                    type="button"
                    aria-pressed={ option.value === props.value }
                    disabled={ option.disabled }
                    className={ cn('group disabled:pointer-events-none disabled:text-dim', TAB) }
                    onClick={
                        () => {
                            props.onSelect(option.value);
                        }
                    }
                >
                    <span>
                        { option.label }
                        { option.count === undefined ? null : (
                            <>
                                { ' ' }
                                <span className={ COUNT }>{ option.count }</span>
                            </>
                        ) }
                    </span>
                </button>
            )) }
        </div>
    );
}
