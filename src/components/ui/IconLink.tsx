import { Link, type LinkComponentProps } from '@tanstack/react-router';
import type { MouseEvent, ReactNode } from 'react';

import { type IconButtonShape, iconButtonClasses } from './classes';

// `state`, `replace`, `resetScroll` — стрілки модалки епізоду (`stepOptions`,
// page-season-episode-modal, D2).
type Props = Pick<LinkComponentProps, 'to' | 'params' | 'search' | 'state' | 'replace' | 'resetScroll'> & {
    id?: string,
    // Доступне ім'я: у посилання лише іконка.
    label: string,
    shape?: IconButtonShape,
    // Посилання, яке після гідратації відкриває попап (`SearchTrigger`): обробник
    // скасовує перехід через `preventDefault()`.
    hasPopup?: 'dialog',
    onClick?: (event: MouseEvent) => void,
    className?: string,
    children: ReactNode
};

export default function IconLink(props: Props) {
    return (
        <Link
            to={ props.to }
            params={ props.params }
            search={ props.search }
            state={ props.state }
            replace={ props.replace }
            resetScroll={ props.resetScroll }
            id={ props.id }
            aria-label={ props.label }
            aria-haspopup={ props.hasPopup }
            className={ iconButtonClasses(props.shape, props.className) }
            onClick={ props.onClick }
        >
            { props.children }
        </Link>
    );
}
