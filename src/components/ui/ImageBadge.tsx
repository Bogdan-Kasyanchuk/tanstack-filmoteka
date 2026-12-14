import type { ReactNode } from 'react';

import cn from '@/lib/cn';

// Бейдж на картинці (D8): рейтинг, 18+, номер епізоду. Темна напівпрозора
// підкладка з розмиттям або червоний для 18+. 16/10 у сітці mobile, 20/12
// від md. Позицію задає картка.
type Props = {
    tone: 'dark' | 'adult',
    className?: string,
    children: ReactNode
};

export default function ImageBadge(props: Props) {
    return (
        <span
            data-tone={ props.tone }
            className={
                cn(
                    [
                        'inline-flex h-4 items-center gap-0.5 rounded-full px-1 text-10 leading-none font-bold text-white',
                        'md:h-5 md:px-2 md:text-12'
                    ],
                    {
                        'bg-bg/74 backdrop-blur-sm': props.tone === 'dark',
                        'bg-adult': props.tone === 'adult'
                    },
                    props.className
                )
            }
        >
            { props.children }
        </span>
    );
}
