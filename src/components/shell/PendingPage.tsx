import CardGridSkeleton from '@/components/cards/CardGridSkeleton';
import { CONTAINER } from '@/components/ui/classes';
import Skeleton from '@/components/ui/Skeleton';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';

// Сторінка завантаження (spec app-shell «Loading page», D5; дошки Loading /
// MobileLoading): `defaultPendingComponent` роутера, з'являється, коли
// клієнтський перехід триває понад `defaultPendingMs` (1 с). SSR її не
// показує — сервер чекає loader'и.
//
// Оголошується лише `role="status"` з «Loading…»; бобіна, рамки й скелетон
// — декор. Бобіна лишається на CSS: 3D-лоадер скасовано (план, зміна 17).
export default function PendingPage() {
    return (
        <div className="px-5">
            <div
                role="status"
                className={
                    cn([
                        'flex flex-col items-center gap-5 pt-10',
                        'md:pt-20'
                    ])
                }
            >
                <div
                    className={
                        cn([
                            'flex items-center gap-4',
                            'md:gap-6'
                        ])
                    }
                >
                    <Reel />
                    <FlyingFrames />
                </div>
                <span
                    className={
                        cn([
                            'text-14 font-bold',
                            'md:text-16'
                        ])
                    }
                >
                    { m.status_loading() }
                </span>
            </div>

            <div
                aria-hidden="true"
                className={
                    cn([
                        CONTAINER,
                        'mt-10 flex flex-col gap-5 px-0',
                        'md:mt-20 md:px-5'
                    ])
                }
            >
                <Skeleton
                    className={
                        cn([
                            'h-5 w-40',
                            'md:h-8 md:w-60'
                        ])
                    }
                />
                <CardGridSkeleton
                    count={ 5 }
                    testId="card-grid-skeleton"
                />
            </div>
        </div>
    );
}

// Отвори бобіни: п'ять по колу через 72°. Відстань від центру — у відсотках
// власного розміру, тож та сама на 92 і 120.
const HOLES = [ 0, 72, 144, 216, 288 ];

function Reel() {
    return (
        <div
            aria-hidden="true"
            className={
                cn([
                    'relative size-23 shrink-0 animate-reel rounded-full bg-raised shadow-2xl ring-3 shadow-black/90 ring-panel',
                    'md:size-30 md:ring-4'
                ])
            }
        >
            <span className="absolute inset-0 m-auto size-1/6 rounded-full bg-white/12" />
            { HOLES.map(angle => (
                <span
                    key={ angle }
                    style={ { transform: `translate(-50%, -50%) rotate(${ angle }deg) translateY(-141%)` } }
                    className="absolute top-1/2 left-1/2 size-1/5 rounded-full bg-bg"
                />
            )) }
        </div>
    );
}

// Три рамки, що вилітають з глибини (`fly`) одна за одною.
const FLY = [ { left: '0%', delay: 0 }, { left: '35%', delay: 0.25 }, { left: '70%', delay: 0.5 } ];

function FlyingFrames() {
    return (
        <div
            aria-hidden="true"
            className={
                cn([
                    'relative h-22.5 w-51 perspective-normal transform-3d',
                    'md:h-28.5 md:w-63'
                ])
            }
        >
            { FLY.map(item => (
                <div
                    key={ item.left }
                    style={ { left: item.left, animationDelay: `${ item.delay }s` } }
                    className="absolute top-0 h-full w-[30%] animate-fly rounded-8 border border-white/6 bg-linear-160 from-raised to-surface"
                />
            )) }
        </div>
    );
}
