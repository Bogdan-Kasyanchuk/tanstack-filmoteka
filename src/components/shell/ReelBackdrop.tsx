import type { CSSProperties } from 'react';

import cn from '@/lib/cn';

// Декор сторінок «не знайдено» й помилки (app-shell-design-system, D5;
// дошки NotFound / Error): плівка, що біжить, і рамки постерів у `drift`.
// Статична CSS-версія — fallback для майбутньої 3D-сцени `3d-404-lost-reel`.
//
// Рамки без зображень (Відхилення, 2): помилка часто означає «TMDB
// недоступний», і декор, що ходить у TMDB, зламався б саме тоді.
// Під `reduce` — нерухомий (глобальне правило app.css), для допоміжних
// технологій його немає.

type Frame = {
    style: CSSProperties
};

const frame = (position: CSSProperties, width: number, transform: string, delay = 0): Frame => ({
    style: { ...position, width, height: width * 1.5, transform, animationDelay: `${ delay }s` }
});

// Позиції, розміри й кути — з дошок.
const DESKTOP: Frame[] = [
    frame({ left: '6%', top: 72 }, 130, 'rotateX(20deg) rotateY(-30deg) rotateZ(-12deg)'),
    frame({ left: '17%', top: 380 }, 120, 'rotateX(-15deg) rotateY(35deg) rotateZ(18deg)', -2),
    frame({ right: '8%', top: 88 }, 130, 'rotateX(15deg) rotateY(18deg) rotateZ(10deg)', -4),
    frame({ right: '19%', top: 400 }, 110, 'rotateX(-25deg) rotateY(-30deg) rotateZ(-20deg)', -6),
    frame({ left: '44%', top: 560 }, 90, 'rotateX(50deg) rotateY(10deg) rotateZ(60deg)', -3)
];

const MOBILE: Frame[] = [
    frame({ left: '4%', top: 32 }, 84, 'rotateX(20deg) rotateY(-30deg) rotateZ(-14deg)'),
    frame({ right: '5%', top: 48 }, 84, 'rotateX(25deg) rotateY(40deg) rotateZ(12deg)', -3),
    frame({ left: '10%', top: 420 }, 72, 'rotateX(-15deg) rotateY(35deg) rotateZ(22deg)', -2),
    frame({ right: '9%', top: 440 }, 72, 'rotateX(-25deg) rotateY(-30deg) rotateZ(-20deg)', -5)
];

const FILM = 'M-20 420 C 120 200, 260 560, 400 380 S 640 140, 740 350 S 920 560, 1020 260';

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
                viewBox="0 0 1000 600"
                preserveAspectRatio="none"
                className="absolute inset-0 size-full"
            >
                <path
                    d={ FILM }
                    fill="none"
                    strokeWidth="22"
                    strokeLinecap="round"
                    className="stroke-raised"
                />
                <path
                    d={ FILM }
                    fill="none"
                    strokeWidth="5"
                    strokeDasharray="7 9"
                    className="animate-film stroke-bg"
                />
            </svg>
            { DESKTOP.map((item, index) => (
                <FrameBox
                    key={ `d${ index }` }
                    frame={ item }
                    className={
                        cn([
                            'hidden',
                            'md:block'
                        ])
                    }
                />
            )) }
            { MOBILE.map((item, index) => (
                <FrameBox
                    key={ `m${ index }` }
                    frame={ item }
                    className="md:hidden"
                />
            )) }
        </div>
    );
}

type FrameBoxProps = {
    frame: Frame,
    className: string
};

function FrameBox(props: FrameBoxProps) {
    return (
        <div
            style={ props.frame.style }
            className={ cn('absolute animate-drift rounded-8 border border-white/6 bg-linear-160 from-raised to-surface shadow-[0_30px_40px_-16px_rgb(0_0_0/0.9)]', props.className) }
        />
    );
}
