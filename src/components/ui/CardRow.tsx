import { useHydrated } from '@tanstack/react-router';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';

import { ChevronLeft, ChevronRight } from '@/components/icons';
import cn from '@/lib/cn';
import { useReducedMotion } from '@/lib/hooks/useReducedMotion';
import { m } from '@/paraglide/messages';

import IconButton from './IconButton';

// Ширина картки й проміжок від `md` (дошка Main): 5 медіа-карток з gap 24 або
// 6 людей з gap 16. `card-row-*` (app.css) віднімає саме ці проміжки.
// Сторінка деталей (page-movie-tv-details, D13): Cast — 8 плиток з gap 16,
// відео — 4 прев'ю з gap 24, а на mobile прев'ю 270, а не 128.
const VARIANTS = {
    media: { list: 'md:gap-6', item: 'md:card-row-5' },
    people: { list: 'md:gap-4', item: 'md:card-row-6' },
    cast: { list: 'md:gap-4', item: 'md:card-row-8' },
    videos: { list: 'md:gap-6', item: 'basis-67.5 md:card-row-4' }
} as const;

// Перший і останній запис «видимі», коли вміщуються майже повністю: ширина
// `(100% − 96) / 5` дробова, і рівно 1.0 браузер може не дати (Risks).
const FULLY_VISIBLE = 0.99;

// Крок стрілки: від початку першого запису до початку другого (картка + gap).
// Ряд з одного запису — на його ширину.
function cardStep(list: HTMLUListElement) {
    const [ first, second ] = list.children;

    if (!first) {
        return 0;
    }

    const start = first.getBoundingClientRect();

    return second ? second.getBoundingClientRect().left - start.left : start.width;
}

type Props<TItem extends { key: string }> = {
    title: string,
    items: TItem[],
    variant: keyof typeof VARIANTS,
    // Картка запису, як у `CardGrid`: ряд не знає про тип карток.
    render: (item: TItem, index: number) => ReactNode,
    // Те, що йде під рядом у тій самій секції («Show all…»).
    footer?: ReactNode
};

// Ряд-карусель (spec ui-kit «Card row»; page-home, D7; O12 — без Swiper).
//
// - Прокрутка — браузерна: `overflow-x-auto` + scroll-snap. Без JS ряд гортається
//   пальцем, тачпадом чи Shift+колесом, а фокус Tab на картці за краєм сам
//   прокручує до неї.
// - Стрілки — `scrollBy` на одну картку разом з проміжком (рішення користувача
//   2026-12-15): відстань між початками першого й другого записів, тож крок
//   однаковий для обох `variant` і кожної ширини. Snap вирівнює на початок картки.
//   Явний `behavior` перекриває CSS `scroll-behavior`, тому reduced motion —
//   тут, у JS.
// - Стан стрілок — `IntersectionObserver` на першому й останньому записі
//   (корінь — сам ряд): жодних обробників на кожен піксель скролу.
// - Стрілки — лише після гідратації (D6) і лише від `md`: без JS вони нічого б
//   не робили, а на mobile ряд гортають пальцем.
// - `-my-2 py-2` (і `md:-mx-2 md:px-2`): прокрутка обрізає вміст по краю
//   ряду, а обводка фокуса картки виступає на 6px. Відступи дають їй місце,
//   від'ємні марджини повертають ряд на лінію контенту.
export default function CardRow<TItem extends { key: string }>(props: Props<TItem>) {
    const headingId = useId();
    const listRef = useRef<HTMLUListElement>(null);
    const hydrated = useHydrated();
    const reducedMotion = useReducedMotion();
    const [ atStart, setAtStart ] = useState(true);
    const [ atEnd, setAtEnd ] = useState(false);

    useEffect(() => {
        const list = listRef.current;
        const first = list?.firstElementChild;
        const last = list?.lastElementChild;

        if (!list || !first || !last) {
            return;
        }

        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                const visible = entry.intersectionRatio >= FULLY_VISIBLE;

                if (entry.target === first) {
                    setAtStart(visible);
                }

                if (entry.target === last) {
                    setAtEnd(visible);
                }
            });
        }, { root: list, threshold: FULLY_VISIBLE });

        observer.observe(first);
        observer.observe(last);

        return () => {
            observer.disconnect();
        };
    }, [ props.items ]);

    const scroll = (direction: 1 | -1) => {
        const list = listRef.current;

        if (!list) {
            return;
        }

        list.scrollBy({ left: direction * cardStep(list), behavior: reducedMotion ? 'auto' : 'smooth' });
    };

    const variant = VARIANTS[ props.variant ];

    return (
        <section aria-labelledby={ headingId }>
            <div className="mb-5 flex items-center gap-3">
                <h2
                    id={ headingId }
                    className={
                        cn([
                            'font-display text-32 leading-[1.05] font-extrabold',
                            'md:text-42',
                            'lg:text-48'
                        ])
                    }
                >
                    { props.title }
                </h2>
                { hydrated ? (
                    <div
                        className={
                            cn([
                                'ml-auto hidden gap-2',
                                'md:flex'
                            ])
                        }
                    >
                        <IconButton
                            label={ m.a11y_previous() }
                            shape="round"
                            disabled={ atStart }
                            onClick={ () => {
                                scroll(-1);
                            } }
                        >
                            <ChevronLeft />
                        </IconButton>
                        <IconButton
                            label={ m.a11y_next() }
                            shape="round"
                            disabled={ atEnd }
                            onClick={ () => {
                                scroll(1);
                            } }
                        >
                            <ChevronRight />
                        </IconButton>
                    </div>
                ) : null }
            </div>
            <ul
                ref={ listRef }
                aria-labelledby={ headingId }
                className={
                    cn([
                        '-mx-5 -my-2 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 py-2 scrollbar-none',
                        'md:-mx-2 md:scroll-px-2 md:px-2',
                        variant.list
                    ])
                }
            >
                { props.items.map((item, index) => (
                    <li
                        key={ item.key }
                        className={
                            cn([
                                'flex min-w-0 shrink-0 basis-32 snap-start',
                                variant.item
                            ])
                        }
                    >
                        { props.render(item, index) }
                    </li>
                )) }
            </ul>
            { props.footer }
        </section>
    );
}
