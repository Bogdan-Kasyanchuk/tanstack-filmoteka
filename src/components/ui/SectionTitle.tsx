import type { ReactNode } from 'react';

import cn from '@/lib/cn';

type Props = {
    id?: string,
    className?: string,
    children: ReactNode
};

// Заголовок секції сторінки (h2): Fira 48 / mobile 32 (дошки, журнал «Projector
// light»). Той самий ритм, що в заголовка `CardRow`.
export default function SectionTitle(props: Props) {
    return (
        <h2
            id={ props.id }
            className={
                cn(
                    [
                        'font-display text-32 leading-[1.05] font-extrabold',
                        'md:text-42',
                        'lg:text-48'
                    ],
                    props.className
                )
            }
        >
            { props.children }
        </h2>
    );
}
