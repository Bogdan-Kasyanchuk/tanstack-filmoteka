import { useHydrated, useNavigate } from '@tanstack/react-router';
import { type MouseEvent, useEffect, useState } from 'react';

import cn from '@/lib/cn';
import { useReducedMotion } from '@/lib/hooks/useReducedMotion';
import { isPlainClick } from '@/lib/plainClick';
import { m } from '@/paraglide/messages';

import { CONTAINER } from './classes';

// «Смуга під табами» (D5): від низу хедера й табів (60 + 40 + 20) до 40 %
// висоти вікна. Поточна — перша секція, що її перетинає: та, що вгорі. Не
// остання — під низькою секцією (Production companies) у смугу заходить і
// наступна, і позначка перескакувала б на неї.
const BAND = '-120px 0px -60% 0px';

export type SectionTab = {
    // id секції на сторінці — він же якір
    id: string,
    label: string,
    // `null` — без лічильника
    count: number | null
};

type Props = {
    sections: readonly SectionTab[],
    // Відступ від сторінки — на самому `nav`: обгортка обмежила б `sticky`.
    className?: string
};

// Навігація секціями сторінки (spec ui-kit «Section tabs»; page-movie-tv-details, D5).
//
// - Пункти — якорі `#id`: без JS це звичайні посилання на секцію тієї самої
//   сторінки. Не `<Link>` роутера: той сам ставить `aria-current="page"`
//   активному посиланню, а на одній адресі «активні» всі пункти, і позначка
//   поточної секції розійшлася б з ним (запасний шлях з Risks D5).
// - Після гідратації клік — `navigate` роутера з тим самим `#`: адреса
//   оновлюється без перезапуску сторінки, прокрутку робить
//   `hashScrollIntoView` (під reduced motion — без плавності), `resetScroll:
//   false` не дає роутеру скинути її нагору. Відступ під хедер і таби —
//   `scroll-mt-*` секцій.
// - Поточний пункт — `IntersectionObserver` на секціях зі смугою `BAND`, без
//   обробників на кожен піксель скролу. До гідратації поточного немає.
// - Від `md` прилипає під хедером (60); на mobile — рядок із прокруткою і
//   затуханням країв.
export default function SectionTabs(props: Props) {
    const hydrated = useHydrated();
    const navigate = useNavigate();
    const reducedMotion = useReducedMotion();
    const [ current, setCurrent ] = useState<string | null>(null);
    const ids = props.sections.map(section => section.id).join(' ');

    useEffect(() => {
        const order = ids.split(' ');
        const visible = new Set<string>();
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    visible.add(entry.target.id);
                } else {
                    visible.delete(entry.target.id);
                }
            }

            const top = order.find(id => visible.has(id));

            if (top) {
                setCurrent(top);
            } else if (entries.some(entry => entry.target.id === order[ 0 ] && (entry.boundingClientRect?.top ?? 0) > 0)) {
                // Перша секція пішла під смугу — сторінку прокрутили вище за всі секції.
                setCurrent(null);
            }
        }, { rootMargin: BAND });

        for (const id of order) {
            const section = document.getElementById(id);

            if (section) {
                observer.observe(section);
            }
        }

        return () => {
            observer.disconnect();
        };
    }, [ ids ]);

    const jump = (event: MouseEvent, id: string) => {
        if (!isPlainClick(event)) {
            return;
        }

        event.preventDefault();
        void navigate({
            to: '.',
            search: true,
            hash: id,
            resetScroll: false,
            hashScrollIntoView: { behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' }
        });
    };

    return (
        <nav
            aria-label={ m.a11y_sections() }
            className={
                cn(
                    [
                        'border-b border-white/8 bg-bg/92',
                        'md:sticky md:top-15 md:z-20 md:bg-bg/88 md:backdrop-blur-md'
                    ],
                    props.className
                )
            }
        >
            <ul
                className={
                    cn([
                        CONTAINER,
                        'flex gap-6 overflow-x-auto scrollbar-none edge-fade',
                        'md:flex-wrap md:gap-7 md:overflow-visible md:mask-none'
                    ])
                }
            >
                { props.sections.map(section => (
                    <li
                        key={ section.id }
                        className="shrink-0"
                    >
                        <a
                            href={ `#${ section.id }` }
                            aria-current={ section.id === current ? 'true' : undefined }
                            className="flex h-10 items-center gap-1 border-b-2 border-transparent px-1 text-16 font-bold whitespace-nowrap text-muted transition hover:text-white aria-[current=true]:border-lamp aria-[current=true]:text-white"
                            onClick={
                                hydrated ? (event => {
                                    jump(event, section.id);
                                }) : undefined
                            }
                        >
                            { section.label }
                            { /* Пробіл — щоб доступне ім'я було «Cast 75», а не «Cast75». */ }
                            { section.count === null ? null : <>{ ' ' }<span className="text-dim">{ section.count }</span></> }
                        </a>
                    </li>
                )) }
            </ul>
        </nav>
    );
}
