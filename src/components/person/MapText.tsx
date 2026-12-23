import type { CSSProperties } from 'react';

import cn from '@/lib/cn';

import { type CareerStar, HALO, project } from './careerMapLayout';

// Підписи карти кар'єри — ті самі елементи на плоскій карті й у сцені (там вони
// в `Html` з drei). Місце і найбільшу ширину задає той, хто рендерить.

type LabelProps = {
    star: CareerStar,
    // На mobile не вміщається.
    wideOnly: boolean,
    style: CSSProperties
};

const GAP = 2;

// Назва над зіркою. Зсунута вліво на стільки ж відсотків своєї ширини, на
// скільки зірка — від лівого краю панелі: тож біля країв вона не обрізається. Тло
// кольору панелі видно лише на сусідніх зірках: там без нього назва не читалася
// (polish-a11y-perf, D2).
export function MapLabel(props: LabelProps) {
    const { x, scale } = project(props.star);
    const lift = props.star.radius * scale + HALO + GAP;

    return (
        <span
            className={ cn('absolute box-content w-max truncate rounded-8 bg-bg/70 px-1 py-px text-12 leading-4 font-bold text-text', { 'hidden md:block': props.wideOnly }) }
            style={
                {
                    ...props.style,
                    transform: `translate(${ (-x * 100).toFixed(1) }%, calc(-100% - ${ lift.toFixed(1) }px))`
                }
            }
            data-label
        >
            { props.star.credit.card.title }
        </span>
    );
}

export function MapYear(props: { year: number, style?: CSSProperties }) {
    return (
        <span
            className="absolute -translate-1/2 text-12 leading-4 font-bold text-muted"
            style={ props.style }
        >
            { props.year }
        </span>
    );
}
