import { Link, type LinkComponentProps } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { type IconButtonShape, iconButtonClasses } from './classes';

type Props = Pick<LinkComponentProps, 'to' | 'params' | 'search'> & {
    // Доступне ім'я: у посилання лише іконка.
    label: string,
    shape?: IconButtonShape,
    className?: string,
    children: ReactNode
};

export default function IconLink(props: Props) {
    return (
        <Link
            to={ props.to }
            params={ props.params }
            search={ props.search }
            aria-label={ props.label }
            className={ iconButtonClasses(props.shape, props.className) }
        >
            { props.children }
        </Link>
    );
}
