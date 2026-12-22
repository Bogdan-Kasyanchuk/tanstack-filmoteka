import { useId } from 'react';

import {
    type CareerMap,
    type CareerStar,
    GLOW,
    HALO,
    HALO_OPACITY,
    LABEL_MAX_WIDTH,
    type MapPoint,
    YEAR_Y,
    floorLines,
    glowOpacity,
    project
} from './careerMapLayout';
import { MapLabel, MapYear } from './MapText';

type Props = {
    map: CareerMap
};

const FLOOR = floorLines();
const GLOW_STOPS = [ 0, 0.25, 0.5, 0.75, 1 ];

// Один знак після коми: на панелі 1240 px це похибка до 0.6 px, а в HTML
// сервера бувають сотні зірок.
function percent(share: number) {
    return `${ (share * 100).toFixed(1) }%`;
}

function Segment(props: { from: MapPoint, to: MapPoint }) {
    const from = project(props.from);
    const to = project(props.to);

    return (
        <line
            x1={ percent(from.x) }
            y1={ percent(from.y) }
            x2={ percent(to.x) }
            y2={ percent(to.y) }
        />
    );
}

// Шар однакових кіл навколо зірок, більших за них на `extra` пікселів.
function Circles(props: { stars: CareerStar[], extra?: number }) {
    return props.stars.map(star => {
        const { x, y, scale } = project(star);

        return (
            <circle
                key={ star.credit.card.key }
                cx={ percent(x) }
                cy={ percent(y) }
                r={ ((star.radius + (props.extra ?? 0)) * scale).toFixed(1) }
            />
        );
    });
}

// Плоска карта кар'єри (3d-person-constellation, D3): у HTML сервера, без JS, на
// слабких пристроях і доки вантажиться сцена. SVG без `viewBox`: відсотки
// тягнуться за панеллю, а радіуси в пікселях лишають зірки круглими.
export default function CareerMapFlat(props: Props) {
    const glowId = useId();
    const { stars, labels, narrowLabels, line, years } = props.map;

    return (
        <div className="relative size-full">
            <svg
                aria-hidden="true"
                className="absolute inset-0 size-full"
            >
                <defs>
                    <radialGradient id={ glowId }>
                        { GLOW_STOPS.map(stop => (
                            <stop
                                key={ stop }
                                offset={ stop }
                                stopColor="var(--color-lamp)"
                                stopOpacity={ glowOpacity(stop).toFixed(3) }
                            />
                        )) }
                    </radialGradient>
                </defs>
                <g
                    className="stroke-white/7"
                    data-floor
                >
                    { FLOOR.map((segment, index) => (
                        <Segment
                            key={ index }
                            { ...segment }
                        />
                    )) }
                </g>
                <g fill={ `url(#${ glowId })` }>
                    <Circles
                        stars={ labels }
                        extra={ GLOW }
                    />
                </g>
                <g
                    className="stroke-white/22"
                    strokeWidth="1.5"
                    strokeDasharray="4 6"
                    data-line
                >
                    { line.slice(1).map((star, index) => (
                        <Segment
                            key={ star.credit.card.key }
                            from={ line[ index ]! }
                            to={ star }
                        />
                    )) }
                </g>
                <g
                    className="fill-lamp"
                    fillOpacity={ HALO_OPACITY }
                >
                    <Circles
                        stars={ stars }
                        extra={ HALO }
                    />
                </g>
                <g
                    className="fill-lamp"
                    data-stars
                >
                    <Circles stars={ stars } />
                </g>
            </svg>
            { labels.map((star, index) => {
                const { x, y } = project(star);

                return (
                    <MapLabel
                        key={ star.credit.card.key }
                        star={ star }
                        wideOnly={ index >= narrowLabels }
                        style={ { left: percent(x), top: percent(y), maxWidth: percent(LABEL_MAX_WIDTH) } }
                    />
                );
            }) }
            { years.map(({ year, x }) => (
                <MapYear
                    key={ year }
                    year={ year }
                    style={ { left: percent(x), top: percent(YEAR_Y) } }
                />
            )) }
        </div>
    );
}
