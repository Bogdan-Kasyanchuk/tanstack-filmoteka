import type { ReactNode } from 'react';

import cn from '@/lib/cn';

type Props = {
    // `h1` — заголовок сторінки схожих (page-similar, D7): ті самі розміри, що
    // в секції, інший рівень.
    as?: 'h1' | 'h2',
    id?: string,
    className?: string,
    children: ReactNode
};

// Заголовок секції сторінки (h2, або h1 через `as`): Fira 48 / mobile 32 (дошки, журнал «Projector
// light»). Той самий ритм, що в заголовка `CardRow`.
export default function SectionTitle(props: Props) {
    const Heading = props.as ?? 'h2';

    return (
        <Heading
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
        </Heading>
    );
}
