import type { ReactNode } from 'react';

import { type IconButtonShape, iconButtonClasses } from './classes';

type Props = {
    id?: string,
    // Доступне ім'я: у кнопки лише іконка.
    label: string,
    shape?: IconButtonShape,
    // `submit` — кнопка форми (`<form method="dialog">` у `Modal`)
    type?: 'button' | 'submit',
    disabled?: boolean,
    onClick?: () => void,
    className?: string,
    children: ReactNode
};

export default function IconButton(props: Props) {
    return (
        <button
            id={ props.id }
            type={ props.type ?? 'button' }
            aria-label={ props.label }
            disabled={ props.disabled }
            className={ iconButtonClasses(props.shape, props.className) }
            onClick={ props.onClick }
        >
            { props.children }
        </button>
    );
}
