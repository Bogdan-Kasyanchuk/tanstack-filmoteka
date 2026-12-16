import type { ReactNode } from 'react';

import cn from '@/lib/cn';

import { type ButtonVariant, buttonClasses } from './classes';
import Spinner from './Spinner';

type Props = {
    variant?: ButtonVariant,
    block?: boolean,
    // Іконка перед текстом; у стані `loading` її місце займає спінер.
    icon?: ReactNode,
    loading?: boolean,
    disabled?: boolean,
    // Кнопка-перемикач розгортання: `aria-expanded` і id того, що вона розгортає.
    expanded?: boolean,
    controls?: string,
    type?: 'button' | 'submit',
    onClick?: () => void,
    className?: string,
    children: ReactNode
};

// Кнопка дії (D8). Перехід на іншу сторінку — `ButtonLink`, не ця.
//
// `loading`: недоступна (`disabled`), зайнята (`aria-busy`), а ширина та сама —
// спінер стає на місце іконки, а без іконки — поверх прозорого тексту, який
// лишається в доступному імені.
export default function Button(props: Props) {
    const overlay = props.loading && !props.icon;

    return (
        <button
            type={ props.type ?? 'button' }
            disabled={ props.disabled || props.loading }
            aria-busy={ props.loading || undefined }
            aria-expanded={ props.expanded }
            aria-controls={ props.controls }
            className={ buttonClasses({ variant: props.variant, block: props.block, className: props.className }) }
            onClick={ props.onClick }
        >
            { overlay ? <Spinner className="absolute inset-0 m-auto" /> : null }
            { props.icon && props.loading ? <Spinner className="size-4.5" /> : props.icon }
            <span className={ cn({ 'text-transparent': overlay }) }>{ props.children }</span>
        </button>
    );
}
