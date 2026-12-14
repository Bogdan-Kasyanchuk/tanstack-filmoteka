import { Link, type LinkComponentProps } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { type ButtonVariant, buttonClasses } from './classes';

type Props = Pick<LinkComponentProps, 'to' | 'params' | 'search'> & {
    variant?: ButtonVariant,
    block?: boolean,
    icon?: ReactNode,
    className?: string,
    children: ReactNode
};

// Кнопка, що веде на іншу сторінку, — посилання роутера (D8, spec ui-kit
// «Link button»): мовний префікс і типобезпечний `to` — від `<Link>`.
// Окремий компонент, а не `Button as={ Link }`: у поліморфному пропсі
// типи `to` / `params` губляться.
export default function ButtonLink(props: Props) {
    return (
        <Link
            to={ props.to }
            params={ props.params }
            search={ props.search }
            className={ buttonClasses({ variant: props.variant, block: props.block, className: props.className }) }
        >
            { props.icon }
            { props.children }
        </Link>
    );
}
