import type { ReactNode } from 'react';

import { type IconButtonShape, iconButtonClasses } from './classes';

type Props = {
    // Доступне ім'я: у кнопки лише іконка.
    label: string,
    shape?: IconButtonShape,
    disabled?: boolean,
    onClick?: () => void,
    className?: string,
    children: ReactNode
};

export default function IconButton(props: Props) {
    return (
        <button
            type="button"
            aria-label={ props.label }
            disabled={ props.disabled }
            className={ iconButtonClasses(props.shape, props.className) }
            onClick={ props.onClick }
        >
            { props.children }
        </button>
    );
}
