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

type Props = {
    // Популярні фільми першої сторінки (`homeHeroQueryOptions`).
    items: HeroItem[]
};

// Hero головної «Popular movies» (spec home-page; D4, D9; дошки Main / Mobile).
//
// Фільми — пропсом, а не з Query: hero тестується без роутера даних, а R3F-сцена
// зміни 13 вбудується сюди замість `PosterRing`, читаючи той самий
// `useHeroCarousel`.
//
// Автопрокрутка дозволена (D4), коли:
// - користувач не просить менше руху;
// - hero хоч трохи на екрані;
// - вкладка видима;
// - фокус з клавіатури не всередині hero — інакше «More details» змінив би
//   ціль під фокусом. Клавіатура від миші відрізняється через `:focus-visible`:
//   клік мишею по стрілці його не дає, і автопрокрутка не стає.
//
// Шари (згори донизу в DOM — знизу догори на екрані): кільце з плямою лампи,
// промінь і пил (`--clip` — форма променя, desktop і mobile різні), градієнти,
// що гасять кільце під текстом, текст і керування.
export default function HomeHero(props: Props) {
    const sectionRef = useRef<HTMLElement>(null);
    const reducedMotion = useReducedMotion();
    const inView = useInView(sectionRef);
    const documentVisible = useDocumentVisible();
    const [ keyboardFocus, setKeyboardFocus ] = useState(false);

    const carousel = useHeroCarousel({
        total: props.items.length,
        canAutoplay: !reducedMotion && inView && documentVisible && !keyboardFocus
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
            ref={ sectionRef }
            aria-label={ m.section_popular_movies() }
            data-testid="home-hero"
            className={
                cn([
                    'relative isolate overflow-hidden bg-radial-[100%_60%_at_50%_30%] from-glow to-bg to-75% [--clip:polygon(108%_-2%,18%_16%,72%_44%)]',
                    'md:h-121.5 md:bg-radial-[80%_80%_at_72%_50%] md:to-72% md:[--clip:polygon(102%_-6%,56%_12%,70%_84%)]'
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
                        className={
                            cn([
                                'absolute inset-x-0 top-4 h-41',
                                'md:-top-1 md:right-5 md:left-auto md:h-113 md:w-191.5'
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
                            'absolute inset-0 hidden',
                            'md:block md:bg-linear-to-r md:from-bg md:via-bg/92 md:via-30% md:to-bg/0 md:to-62%'
                        ])
                    }
                />
                <div
                    className={
                        cn([
                            'absolute inset-0 bg-linear-to-t from-bg via-bg/85 via-40% to-bg/0 to-62%',
                            'md:via-bg/0 md:via-22%'
                        ])
                    }
                />
            </div>
            <div
                className={
                    cn([
                        CONTAINER,
                        'relative pt-77.5',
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
