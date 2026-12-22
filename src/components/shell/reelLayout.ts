// Декор 404 у числах (3d-404-lost-reel, D1, D3): з них `ReelBackdrop` робить CSS,
// а `LostReelScene` — місця тіл. Тому падіння починається рівно з плоскої
// версії. Без three.js: файл потрапляє в спільний бандл.
//
// Одиниця сцени — 100 px, початок координат — центр контейнера, вісь Y — вгору.

const UNIT = 100;

// Висота постера відносно ширини.
export const FRAME_RATIO = 1.5;

export type ReelFrame = {
    // Від якого краю контейнера й на скільки відступає рамка, % його ширини.
    side: 'left' | 'right',
    inset: number,
    // Пікселі.
    top: number,
    width: number,
    // `rotateX`, `rotateY`, `rotateZ` — градуси, осі CSS.
    rotate: [ number, number, number ],
    // Зсув анімації `drift`, секунди.
    delay: number
};

export type ReelSize = {
    // `perspective` контейнера в одиницях сцени.
    perspective: number,
    // На скільки пікселів полотно ширше за контейнер з кожного боку: кут
    // нахиленого постера ближчий до камери й виступає за стіну.
    margin: number,
    // Від середини до передньої й задньої стін, одиниці сцени.
    depth: number,
    frames: ReelFrame[]
};

// Свої рамки для кожної ширини: від `md` — desktop.
export type ReelKind = 'desktop' | 'mobile';

type Box = {
    width: number,
    height: number
};

// Позиції, розміри й кути — з дошок.
export const REEL_DESKTOP: ReelSize = {
    perspective: 12,
    margin: 40,
    depth: 0.8,
    frames: [
        { side: 'left', inset: 6, top: 72, width: 130, rotate: [ 20, -30, -12 ], delay: 0 },
        { side: 'left', inset: 17, top: 380, width: 120, rotate: [ -15, 35, 18 ], delay: -2 },
        { side: 'right', inset: 8, top: 88, width: 130, rotate: [ 15, 18, 10 ], delay: -4 },
        { side: 'right', inset: 19, top: 400, width: 110, rotate: [ -25, -30, -20 ], delay: -6 },
        { side: 'left', inset: 44, top: 560, width: 90, rotate: [ 50, 10, 60 ], delay: -3 }
    ]
};

export const REEL_MOBILE: ReelSize = {
    perspective: 8,
    margin: 20,
    depth: 0.65,
    frames: [
        { side: 'left', inset: 4, top: 32, width: 84, rotate: [ 20, -30, -14 ], delay: 0 },
        { side: 'right', inset: 5, top: 48, width: 84, rotate: [ 25, 40, 12 ], delay: -3 },
        { side: 'left', inset: 10, top: 420, width: 72, rotate: [ -15, 35, 22 ], delay: -2 },
        { side: 'right', inset: 9, top: 440, width: 72, rotate: [ -25, -30, -20 ], delay: -5 }
    ]
};

// Центр рамки. Навколо нього вона й повертається (`transform-origin` типовий).
export function frameCenter(frame: ReelFrame, box: Box): [ number, number ] {
    const fromEdge = box.width * frame.inset / 100 + frame.width / 2;
    const left = frame.side === 'left' ? fromEdge : box.width - fromEdge;
    const top = frame.top + frame.width * FRAME_RATIO / 2;

    return [ (left - box.width / 2) / UNIT, (box.height / 2 - top) / UNIT ];
}

// Кути Ейлера `XYZ`, радіани. У CSS вісь Y дивиться вниз, тож повороти навколо X
// і Z — з протилежним знаком.
export function frameRotation(frame: ReelFrame): [ number, number, number ] {
    const [ x, y, z ] = frame.rotate.map(degrees => degrees * Math.PI / 180) as [ number, number, number ];

    return [ -x, y, -z ];
}

type Point = [ number, number ];

// Плівка: дуги Безьє в полі 1000×600, яке розтягнуто на весь контейнер.
export const FILM_VIEW: Box = { width: 1000, height: 600 };

const FILM_START: Point = [ -20, 420 ];
const FILM_ARCS: [ Point, Point, Point ][] = [
    [ [ 120, 200 ], [ 260, 560 ], [ 400, 380 ] ],
    [ [ 540, 200 ], [ 640, 140 ], [ 740, 350 ] ],
    [ [ 840, 560 ], [ 920, 560 ], [ 1020, 260 ] ]
];

export const FILM_PATH = [
    `M ${ FILM_START.join(' ') }`,
    ...FILM_ARCS.map(arc => `C ${ arc.map(point => point.join(' ')).join(', ') }`)
].join(' ');

// Товщина стрічки й перфорації та крок перфорації — у тому самому полі.
export const FILM_WIDTH = 22;
export const FILM_HOLE = { width: 5, length: 7, gap: 9 };

const SAMPLES_PER_ARC = 100;

function bezier(from: Point, arc: [ Point, Point, Point ], t: number): Point {
    const s = 1 - t;
    const at = (axis: 0 | 1) => (
        s ** 3 * from[ axis ] + 3 * s ** 2 * t * arc[ 0 ][ axis ] + 3 * s * t ** 2 * arc[ 1 ][ axis ] + t ** 3 * arc[ 2 ][ axis ]
    );

    return [ at(0), at(1) ];
}

// `count` точок плівки через рівні відрізки її довжини, одиниці сцени.
export function filmPoints(box: Box, count: number): Point[] {
    const toScene = ([ x, y ]: Point): Point => [
        (x / FILM_VIEW.width - 0.5) * box.width / UNIT,
        (0.5 - y / FILM_VIEW.height) * box.height / UNIT
    ];
    const samples = [ toScene(FILM_START) ];

    FILM_ARCS.forEach((arc, index) => {
        const from = FILM_ARCS[ index - 1 ]?.[ 2 ] ?? FILM_START;

        for (let step = 1; step <= SAMPLES_PER_ARC; step++) {
            samples.push(toScene(bezier(from, arc, step / SAMPLES_PER_ARC)));
        }
    });

    const lengths = [ 0 ];

    for (let index = 1; index < samples.length; index++) {
        const [ from, to ] = [ samples[ index - 1 ]!, samples[ index ]! ];

        lengths.push(lengths[ index - 1 ]! + Math.hypot(to[ 0 ] - from[ 0 ], to[ 1 ] - from[ 1 ]));
    }

    return Array.from({ length: count }, (_, index) => {
        const target = lengths.at(-1)! * index / (count - 1);
        const next = Math.max(1, lengths.findIndex(length => length >= target - 1e-9));
        const [ from, to ] = [ samples[ next - 1 ]!, samples[ next ]! ];
        const share = (target - lengths[ next - 1 ]!) / (lengths[ next ]! - lengths[ next - 1 ]!);

        return [ from[ 0 ] + (to[ 0 ] - from[ 0 ]) * share, from[ 1 ] + (to[ 1 ] - from[ 1 ]) * share ];
    });
}

// Точка сцени на глибині `z` під вказівником (пікселі полотна). Камера стоїть
// навпроти центра полотна, а площина z = 0 має масштаб 1:1.
export function pointOnPlane(pointer: { x: number, y: number }, canvas: Box, perspective: number, z: number): Point {
    const scale = (perspective - z) / perspective / UNIT;

    return [ (pointer.x - canvas.width / 2) * scale, (canvas.height / 2 - pointer.y) * scale ];
}

// Постер у руці (D5): швидкість, яка веде його до вказівника. Чим більше число,
// тим щільніше він тримається руки.
const DRAG_STIFFNESS = 15;

// Одиниць сцени на секунду: з більшою кидок пробивав би стіни.
export const MAX_DRAG_SPEED = 40;

export function dragVelocity(target: Point, position: { x: number, y: number }) {
    const x = (target[ 0 ] - position.x) * DRAG_STIFFNESS;
    const y = (target[ 1 ] - position.y) * DRAG_STIFFNESS;
    const limit = Math.min(1, MAX_DRAG_SPEED / Math.max(Math.hypot(x, y), 1e-6));

    return { x: x * limit, y: y * limit, z: 0 };
}
