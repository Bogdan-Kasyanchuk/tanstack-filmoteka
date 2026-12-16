import cn from '@/lib/cn';

import Breadcrumbs, { type Crumb } from './Breadcrumbs';

type Props = {
    crumbs: Crumb[],
    title: string,
    description?: string
};

// Початок сторінки розділу (D8, дошки Movies / MobileMovies): крихти → 20 →
// h1 72 (mobile 44) → 12 → опис 16 (14). Горизонтальні відступи — від
// контейнера сторінки.
export default function PageHeading(props: Props) {
    return (
        <div
            className={
                cn([
                    'pt-4',
                    'md:pt-8'
                ])
            }
        >
            <Breadcrumbs items={ props.crumbs } />
            <h1
                className={
                    cn([
                        'mt-5 font-display text-44 leading-[1.05] font-extrabold',
                        'md:text-56',
                        'lg:text-72'
                    ])
                }
            >
                { props.title }
            </h1>
            { props.description ? (
                <p
                    className={
                        cn([
                            'mt-3 text-14 text-muted',
                            'md:text-16'
                        ])
                    }
                >
                    { props.description }
                </p>
            ) : null }
        </div>
    );
}
