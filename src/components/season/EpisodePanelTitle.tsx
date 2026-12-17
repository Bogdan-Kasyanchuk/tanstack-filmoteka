import type { ReactNode } from 'react';

import cn from '@/lib/cn';

type Props = {
    children: ReactNode
};

// Заголовок групи в панелі модалки епізоду (Cast, Crew, Stills, Videos):
// 24/700, mobile 20 (дошки EpisodeModalCast / EpisodeModalMedia). Без JS
// панелі йдуть підряд, і ці заголовки їх розділяють (D5).
export default function EpisodePanelTitle(props: Props) {
    return (
        <h3
            className={
                cn([
                    'text-20 leading-[1.2] font-bold',
                    'md:text-24'
                ])
            }
        >
            { props.children }
        </h3>
    );
}
