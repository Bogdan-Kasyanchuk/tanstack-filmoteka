import type { ReactNode } from 'react';

import cn from '@/lib/cn';

type Props = {
    // Кільце оцінки ліворуч від тексту (User score).
    ring?: ReactNode,
    // mobile: на весь ряд сітки з двох колонок (User score над парою плиток).
    wide?: boolean,
    value: string,
    label: string
};

// Плитка статистики hero (spec «Details statistics»; page-movie-tv-details, D9;
// дошки `.stat` / `.mstat`): h60, р12, мін. 90, фон `.06`, рамка `.08`;
// число 20/700 (mobile 16) над підписом 12/600. User score — з кільцем, і тоді
// «число» — підпис «User score» 16 (14), а «підпис» — кількість голосів.
export default function StatTile(props: Props) {
    return (
        <div
            className={
                cn([
                    'flex h-15 min-w-22.5 items-center gap-2 rounded-12 border border-white/8 bg-white/6 px-3',
                    { 'col-span-full': props.wide },
                    'md:col-auto'
                ])
            }
        >
            { props.ring }
            <div className="flex min-w-0 flex-col gap-0.5">
                <span
                    className={
                        cn(
                            'font-bold whitespace-nowrap',
                            props.ring ? [ 'text-14', 'md:text-16' ] : [ 'text-16', 'md:text-20 md:tracking-[-0.01em]' ]
                        )
                    }
                >
                    { props.value }
                </span>
                { ' ' }
                <span className="text-12 font-semibold whitespace-nowrap text-text/80">{ props.label }</span>
            </div>
        </div>
    );
}
