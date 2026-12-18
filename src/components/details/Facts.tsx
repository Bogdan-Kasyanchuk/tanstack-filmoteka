import cn from '@/lib/cn';

import type { Fact } from './detailsFacts';

type Props = {
    facts: readonly Fact[],
    className?: string
};

// Факти тайтлу (spec «Overview and facts»; дошки `.facts` / `.mfacts`): панель
// р16, сітка 2 колонки; `dt` 12/600 капсом над `dd` 16/700 (mobile 14).
// `wide` — на всю ширину; WebSite — посиланням лампою в новій вкладці.
export default function Facts(props: Props) {
    if (props.facts.length === 0) {
        return null;
    }

    return (
        <dl
            className={
                cn(
                    [
                        'grid grid-cols-2 content-start gap-4 rounded-16 border border-white/6 bg-surface p-4',
                        'md:gap-x-6 md:gap-y-5 md:p-6'
                    ],
                    props.className
                )
            }
        >
            { props.facts.map(fact => (
                <div
                    key={ fact.key }
                    className={ cn('min-w-0', { 'col-span-2': fact.wide }) }
                >
                    <dt className="mb-2 text-12 font-semibold tracking-[0.06em] text-muted uppercase">{ fact.label }</dt>
                    <dd
                        className={
                            cn([
                                'text-14 font-bold wrap-anywhere',
                                'md:text-16'
                            ])
                        }
                    >
                        { 'href' in fact ? (
                            <a
                                href={ fact.href }
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-lamp hover:underline hover:underline-offset-4"
                            >
                                { fact.href }
                            </a>
                        ) : fact.value }
                    </dd>
                </div>
            )) }
        </dl>
    );
}
