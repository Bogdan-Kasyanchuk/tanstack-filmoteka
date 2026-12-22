import { useHydrated } from '@tanstack/react-router';

import { ChevronLeft, ChevronRight, Pause, Play } from '@/components/icons';
import { iconButtonClasses } from '@/components/ui/classes';
import IconButton from '@/components/ui/IconButton';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';

type Props = {
    // Поточний фільм, від 0.
    index: number,
    total: number,
    paused: boolean,
    // Під reduced motion автопрокрутки немає — і кнопки паузи теж (D4).
    reducedMotion: boolean,
    onPrevious: () => void,
    onNext: () => void,
    onTogglePause: () => void,
    // Місце групи в hero.
    className?: string
};

// Керування hero (spec home-page «Hero carousel controls», «Hero autoplay»;
// дошки Main / Mobile): «Previous movie», лічильник «N / M», «Next movie»,
// «Pause autoplay».
//
// - Лише після гідратації (D6): без JS кнопки нічого б не робили. Група
//   позиціонована абсолютно, тож її поява не зсуває hero.
// - Пауза — перемикач: підпис незмінний, стан — `aria-pressed`, а іконка
//   показує, що зробить натискання. Прихована двічі: `motion-reduce:hidden`
//   — з першого кадру, ще до того, як JS дізнається про налаштування;
//   `reducedMotion` — щоб кнопки не було й у дереві доступності.
// - На mobile група завширшки з екран і лежить над кільцем: вказівник беруть
//   лише самі кнопки й лічильник.
export default function HeroControls(props: Props) {
    const hydrated = useHydrated();

    if (!hydrated) {
        return null;
    }

    return (
        <div
            role="group"
            aria-label={ m.a11y_popular_movies_carousel() }
            className={ cn('flex items-center gap-2 *:pointer-events-auto', props.className) }
        >
            <IconButton
                label={ m.a11y_previous_movie() }
                shape="round"
                onClick={ props.onPrevious }
            >
                <ChevronLeft />
            </IconButton>
            <span className="min-w-14 text-center text-12 font-bold whitespace-nowrap text-text tabular-nums">
                <span className="text-white">{ props.index + 1 }</span>
                { ' ' }
                <span className="text-dim">
                    /
                    { ' ' }
                    { props.total }
                </span>
            </span>
            <IconButton
                label={ m.a11y_next_movie() }
                shape="round"
                onClick={ props.onNext }
            >
                <ChevronRight />
            </IconButton>
            { props.reducedMotion ? null : (
                <button
                    type="button"
                    aria-label={ m.a11y_pause_autoplay() }
                    aria-pressed={ props.paused }
                    className={ iconButtonClasses('round', 'aria-pressed:border-lamp/60 aria-pressed:text-lamp motion-reduce:hidden') }
                    onClick={ props.onTogglePause }
                >
                    { props.paused ? <Play size={ 16 } /> : <Pause /> }
                </button>
            ) }
        </div>
    );
}
