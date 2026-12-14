import type { ReactNode } from 'react';

import cn from '@/lib/cn';

type FrameProps = {
    children: ReactNode
};

// Постер картки 2:3 (D7): фон `panel` — плейсхолдер, поки вантажиться
// картинка (O13); на hover картки (`group`) — нахил до світла
// (`poster-lit`, лише motion-safe) і рамка лампи (`shadow-poster-lit`).
export function PosterFrame(props: FrameProps) {
    return (
        <div className="relative aspect-2/3 overflow-hidden rounded-12 bg-panel shadow-poster poster-lit group-hover:shadow-poster-lit">
            { props.children }
        </div>
    );
}

type CaptionProps = {
    title: string,
    meta: string
};

// Підпис картки: назва у 2 рядки, під нею «тип · рік». 12 у сітці mobile.
// `{ ' ' }` — щоб доступне ім'я було «Title Movie · 2026», а не «TitleMovie».
export function CardCaption(props: CaptionProps) {
    return (
        <div className="flex min-w-0 flex-col gap-0.5">
            <span
                className={
                    cn([
                        'line-clamp-2 text-12 leading-[1.3] font-bold wrap-anywhere',
                        'md:text-16'
                    ])
                }
            >
                { props.title }
            </span>
            { ' ' }
            <span className="truncate text-12 font-medium text-muted">{ props.meta }</span>
        </div>
    );
}

// Обгортка-посилання картки: `group` для hover постера, фокус з відступом 4.
export const CARD_LINK = 'group flex min-w-0 flex-col gap-2 rounded-12 text-text transition hover:text-white focus-visible:outline-offset-4';
