import { useNavigate } from '@tanstack/react-router';
import { type FocusEvent, useRef, useState } from 'react';

import { CONTAINER } from '@/components/ui/classes';
import cn from '@/lib/cn';
import { useDocumentVisible } from '@/lib/hooks/useDocumentVisible';
import { useInView } from '@/lib/hooks/useInView';
import { useReducedMotion } from '@/lib/hooks/useReducedMotion';
import { m } from '@/paraglide/messages';
import type { HeroItem } from '@/tmdb/schemas/hero';

import HeroControls from './HeroControls';
import HeroInfo from './HeroInfo';
import PosterRing from './PosterRing';
import { useHeroCarousel } from './useHeroCarousel';

// Коли кільце «на екрані» для автопрокрутки: 95 % його сцени нижче хедера
// (`h-15`, липкий). Сцена мусить лежати всередині hero: частину, що виступає
// за край, обрізає `overflow-hidden` секції, і частка вгорі сторінки була б
// менша за поріг. Автопрокрутка стає після ~20px прокрутки.
const RING_IN_VIEW = { threshold: 0.95, rootMargin: '-60px 0px 0px 0px' };

type Props = {
    // Популярні фільми першої сторінки (`homeHeroQueryOptions`).
    items: HeroItem[]
};

// Hero головної «Popular movies» (spec home-page; D4, D9; дошки Main / Mobile).
//
// Фільми — пропсом, а не з Query: hero тестується без роутера даних.
//
// Поточний фільм знає лише `useHeroCarousel`: кільце читає `position`, а його
// жести просять кроки через `move`, як кнопки (3d-home-poster-ring, D8). Кільце —
// CSS: 3D-сцена нічим помітним від нього не відрізнялася (там само, D10).
//
// Автопрокрутка дозволена (D4), коли:
// - користувач не просить менше руху;
// - кільце (майже) цілком на екрані під липким хедером: на mobile висота
//   hero — за текстом, і крок під час прокрутки зсував би все, що нижче;
// - вкладка видима;
// - кільце не тримають, перетягуючи;
// - фокус з клавіатури не всередині hero — інакше «More details» змінив би
//   ціль під фокусом. Клавіатура від миші відрізняється через `:focus-visible`:
//   клік мишею по стрілці його не дає, і автопрокрутка не стає.
//
// Шари (згори донизу в DOM — знизу догори на екрані): кільце з плямою лампи,
// промінь і пил (`--clip` — форма променя, desktop і mobile різні), градієнти,
// що гасять кільце під текстом, зерно плівки, текст і керування.
//
// Контейнер тексту накриває всю секцію, тож вказівник крізь нього проходить до
// кільця (`pointer-events-none`), а самі тексти й кнопки його повертають собі
// (3d-home-poster-ring, D7).
export default function HomeHero(props: Props) {
    const ringRef = useRef<HTMLDivElement>(null);
    const reducedMotion = useReducedMotion();
    const ringInView = useInView(ringRef, RING_IN_VIEW);
    const documentVisible = useDocumentVisible();
    const [ keyboardFocus, setKeyboardFocus ] = useState(false);
    const [ dragging, setDragging ] = useState(false);
    const navigate = useNavigate();

    const carousel = useHeroCarousel({
        total: props.items.length,
        canAutoplay: !reducedMotion && ringInView && documentVisible && !keyboardFocus && !dragging
    });

    const onFocus = (event: FocusEvent<HTMLElement>) => {
        setKeyboardFocus(event.target.matches(':focus-visible'));
    };

    // Фокус пішов за межі hero. Перехід усередині hero — це новий `focus`.
    const onBlur = (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
            setKeyboardFocus(false);
        }
    };

    const item = props.items[ carousel.index ];

    if (!item) {
        return null;
    }

    return (
        <section
            aria-label={ m.section_popular_movies() }
            data-testid="home-hero"
            className={
                cn([
                    'relative isolate overflow-hidden bg-radial-[100%_60%_at_50%_30%] from-glow to-bg to-75% [--clip:polygon(108%_-2%,18%_16%,72%_44%)]',
                    'md:h-110 md:bg-radial-[80%_80%_at_72%_50%] md:to-72% md:[--clip:polygon(102%_-6%,56%_12%,70%_84%)]'
                ])
            }
            onFocus={ onFocus }
            onBlur={ onBlur }
        >
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10"
            >
                <div
                    className={
                        cn([
                            CONTAINER,
                            'relative h-full'
                        ])
                    }
                >
                    <div
                        ref={ ringRef }
                        className={
                            cn([
                                'absolute inset-x-0 top-4 h-41',
                                'md:top-0 md:right-5 md:left-auto md:h-86 md:w-191.5'
                            ])
                        }
                    >
                        <PosterRing
                            items={ props.items }
                            position={ carousel.position }
                            className={
                                cn([
                                    'absolute inset-0',
                                    'md:origin-top-right md:scale-95'
                                ])
                            }
                            onMove={ carousel.move }
                            onOpen={ () => {
                                void navigate({ to: '/movies/$id', params: { id: item.id } });
                            } }
                            onDragChange={ setDragging }
                        />
                        <div
                            className={
                                cn([
                                    'top-1/2 left-1/2 size-75 -translate-1/2 pool',
                                    'md:size-110'
                                ])
                            }
                        />
                    </div>
                </div>
                <div className="beam" />
                <div className="motes" />
                <div
                    className={
                        cn([
                            'absolute inset-0 hidden soft-shade [--shade-angle:90deg] [--shade-color:--alpha(var(--color-bg)/92%)] [--shade-edge:var(--color-bg)] [--shade-end:62%] [--shade-start:30%]',
                            'md:block'
                        ])
                    }
                />
                <div
                    className={
                        cn([
                            'absolute inset-0 soft-shade [--shade-color:--alpha(var(--color-bg)/85%)] [--shade-edge:var(--color-bg)] [--shade-end:62%] [--shade-start:40%]',
                            'md:[--shade-color:var(--color-bg)] md:[--shade-end:22%] md:[--shade-start:0%]'
                        ])
                    }
                />
            </div>
            { /* Поза шаром декору: зерно змішується і з тлом секції. */ }
            <div
                aria-hidden="true"
                className="-z-10 grain"
            />
            <div
                className={
                    cn([
                        CONTAINER,
                        'pointer-events-none relative pt-77.5',
                        'md:flex md:h-full md:flex-col md:justify-end md:pt-10'
                    ])
                }
            >
                <HeroInfo
                    item={ item }
                    rank={ carousel.index + 1 }
                    live={ carousel.lastChange === 'user' ? 'polite' : 'off' }
                />
                <HeroControls
                    index={ carousel.index }
                    total={ props.items.length }
                    paused={ carousel.paused }
                    reducedMotion={ reducedMotion }
                    className={
                        cn([
                            'absolute inset-x-5 top-62.5 justify-center',
                            'md:top-auto md:right-5 md:bottom-0 md:left-auto md:justify-end'
                        ])
                    }
                    onPrevious={ carousel.previous }
                    onNext={ carousel.next }
                    onTogglePause={ carousel.togglePause }
                />
            </div>
        </section>
    );
}
