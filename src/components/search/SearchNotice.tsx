import type { ReactNode } from 'react';

import { Search } from '@/components/icons';
import cn from '@/lib/cn';

type Props = {
    title: string,
    description: string,
    action?: ReactNode
};

// Панель замість сітки (D11; дошки SearchStart / SearchEmpty та їхні Mobile-):
// запрошення без запиту й «Nothing found» — один вигляд, дія необов'язкова.
export default function SearchNotice(props: Props) {
    return (
        <div
            className={
                cn([
                    'flex flex-col items-center gap-5 rounded-16 border border-white/6 bg-surface px-5 py-10 text-center',
                    'md:py-20'
                ])
            }
        >
            <span className="flex size-22 items-center justify-center rounded-full bg-white/6 text-muted">
                <Search size={ 36 } />
            </span>
            <div className="flex flex-col items-center gap-3">
                <h2
                    className={
                        cn([
                            'font-display text-28 leading-[1.05] font-extrabold',
                            'md:text-48'
                        ])
                    }
                >
                    { props.title }
                </h2>
                <p
                    className={
                        cn([
                            'max-w-90 text-14 leading-relaxed text-balance text-muted',
                            'md:text-16'
                        ])
                    }
                >
                    { props.description }
                </p>
            </div>
            { props.action }
        </div>
    );
}
