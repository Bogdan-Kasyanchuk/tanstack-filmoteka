import type { ReactNode } from 'react';

import cn from '@/lib/cn';

// Бейдж сторінки (D8, дошка UI kit «Badges»): акцентний — тип, розділ,
// ERROR; нейтральний — рік, дата, кількість; червоний — 18+.
// `md` — 24/14 (desktop), `sm` — 20/12 (mobile, картки, рядки модалок).
type Props = {
    tone: 'accent' | 'neutral' | 'adult',
    size?: 'md' | 'sm',
    className?: string,
    children: ReactNode
};

export default function Badge(props: Props) {
    return (
        <span
            data-tone={ props.tone }
            className={
                cn(
                    'inline-flex items-center gap-0.5 rounded-full px-2 leading-none font-bold',
                    {
                        'h-6 text-14': (props.size ?? 'md') === 'md',
                        'h-5 text-12': props.size === 'sm',
                        'bg-lamp text-lamp-ink': props.tone === 'accent',
                        'border border-white/8 bg-white/8 text-white': props.tone === 'neutral',
                        'bg-adult text-white': props.tone === 'adult'
                    },
                    props.className
                )
            }
        >
            { props.children }
        </span>
    );
}
