import cn from '@/lib/cn';

import { FILM_HOLE, FILM_PATH, FILM_VIEW, FILM_WIDTH, FRAME_RATIO, REEL_DESKTOP, REEL_MOBILE, type ReelFrame, type ReelKind } from './reelLayout';

// Декор сторінок «не знайдено» й помилки (app-shell-design-system, D5;
// дошки NotFound / Error): плівка, що біжить, і рамки постерів у `drift`.
// На 404 це плоска версія 3D-сцени (3d-404-lost-reel): місця, кути й крива —
// у `reelLayout.ts`, спільні з `LostReelScene`.
//
// Рамки без зображень (Відхилення, 2): помилка часто означає «TMDB
// недоступний», і декор, що ходить у TMDB, зламався б саме тоді.
// Під `reduce` — нерухомий (глобальне правило app.css), для допоміжних
// технологій його немає.

export default function ReelBackdrop() {
    return (
        <div
            aria-hidden="true"
            data-testid="reel-backdrop"
            className={
                cn([
                    'pointer-events-none absolute inset-y-0 right-5 left-5 mx-auto max-w-320 perspective-midrange',
                    'md:perspective-distant'
                ])
            }
        >
            <svg
                viewBox={ `0 0 ${ FILM_VIEW.width } ${ FILM_VIEW.height }` }
                preserveAspectRatio="none"
                className="absolute inset-0 size-full"
            >
                <path
                    d={ FILM_PATH }
                    fill="none"
                    strokeWidth={ FILM_WIDTH }
                    strokeLinecap="round"
                    className="stroke-raised"
                />
                <path
                    d={ FILM_PATH }
                    fill="none"
                    strokeWidth={ FILM_HOLE.width }
                    strokeDasharray={ `${ FILM_HOLE.length } ${ FILM_HOLE.gap }` }
                    className="animate-film stroke-bg"
                />
            </svg>
            { REEL_DESKTOP.frames.map((item, index) => (
                <FrameBox
                    key={ `d${ index }` }
                    kind="desktop"
                    frame={ item }
                    className={
                        cn([
                            'hidden',
                            'md:block'
                        ])
                    }
                />
            )) }
            { REEL_MOBILE.frames.map((item, index) => (
                <FrameBox
                    key={ `m${ index }` }
                    kind="mobile"
                    frame={ item }
                    className="md:hidden"
                />
            )) }
        </div>
    );
}

type FrameBoxProps = {
    kind: ReelKind,
    frame: ReelFrame,
    className: string
};

function FrameBox(props: FrameBoxProps) {
    const { side, inset, top, width, rotate, delay } = props.frame;

    return (
        <div
            data-frame={ props.kind }
            style={
                {
                    [ side ]: `${ inset }%`,
                    top,
                    width,
                    height: width * FRAME_RATIO,
                    transform: `rotateX(${ rotate[ 0 ] }deg) rotateY(${ rotate[ 1 ] }deg) rotateZ(${ rotate[ 2 ] }deg)`,
                    animationDelay: `${ delay }s`
                }
            }
            className={ cn('absolute animate-drift rounded-8 border border-white/6 bg-linear-160 from-raised to-surface shadow-[0_30px_40px_-16px_rgb(0_0_0/0.9)]', props.className) }
        />
    );
}
