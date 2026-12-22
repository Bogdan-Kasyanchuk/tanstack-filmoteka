import type { ReactNode } from 'react';

import cn from '@/lib/cn';

type Props = {
    // Декор за колонкою: `ReelBackdrop` або його 3D-версія `LostReel`.
    backdrop: ReactNode,
    children: ReactNode
};

// Каркас сторінок «не знайдено» й помилки (D5): декор на всю ширину, колонка
// 640 по центру з відступом 128 (mobile 152) і проміжками 20.
export default function StateLayout(props: Props) {
    return (
        <section
            className={
                cn([
                    'relative min-h-150 overflow-hidden pb-10',
                    'md:min-h-190'
                ])
            }
        >
            { props.backdrop }
            <div
                className={
                    cn([
                        'relative mx-auto flex max-w-160 flex-col items-center gap-5 px-5 pt-38 text-center',
                        'md:pt-32'
                    ])
                }
            >
                { props.children }
            </div>
        </section>
    );
}

// Тексти під заголовком: 20/14 на mobile, 24/16 від md.
export function StateText(props: { title: string, description: string }) {
    return (
        <div className="flex flex-col items-center gap-3">
            <p
                className={
                    cn([
                        'text-20 font-bold',
                        'md:text-24'
                    ])
                }
            >
                { props.title }
            </p>
            <p
                className={
                    cn([
                        'text-14 leading-relaxed text-muted',
                        'md:text-16'
                    ])
                }
            >
                { props.description }
            </p>
        </div>
    );
}

export const STATE_BADGE = 'md:h-6 md:text-14';
