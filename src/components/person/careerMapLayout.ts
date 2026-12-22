import type { Credit } from './filmographyGroups';

// Розрахунок карти кар'єри (3d-person-constellation, D1, D2, D8) — один на
// плоску карту й на сцену, тож зірки в них на тих самих місцях.
//
// Координати не залежать від розміру панелі, якого сервер не знає: `x` — частка
// її ширини (0 — лівий край), `y` — частка висоти (0 — верх), `z` — глибина в
// частках висоти (більше — ближче до глядача).
export type MapPoint = {
    x: number,
    y: number,
    z: number
};

export type CareerStar = MapPoint & {
    credit: Credit,
    // Пікселі, для зірки з `z = 0`.
    radius: number
};

export type CareerMap = {
    // За датою.
    stars: CareerStar[],
    years: { year: number, x: number }[],
    // Перші `narrowLabels` вміщаються на будь-якій панелі, решта — лише від `md`.
    labels: CareerStar[],
    narrowLabels: number,
    // Ті самі зірки, що в `labels`, але за датою.
    line: CareerStar[]
};

const MIN_STARS = 3;
// Поля панелі, які займають зірки.
const LEFT = 0.08;
const RIGHT = 0.92;
const TOP = 0.2;
const BOTTOM = 0.75;
// Оцінки відділу майже рівні — однаково показуємо щонайменше два бали.
const MIN_SCORE_SPAN = 2;
const MAX_SCORE = 10;
const MIN_RADIUS = 4.5;
const MAX_RADIUS = 10;
const DEPTH_STEP = 0.1;
export const MAX_DEPTH = 0.35;

const MAX_LABELS = 6;
const MAX_NARROW_LABELS = 4;
// Далі за місцем — маловідомі тайтли: краще менше підписів, ніж випадкові.
const LABEL_CANDIDATES = 20;
const MAX_YEARS = 5;
// Найширша назва — чверть панелі, далі обрізається.
export const LABEL_MAX_WIDTH = 0.25;
// Чи накладуться назви, рахуємо для найвужчої панелі — mobile 390 і `md`: на
// ширшій вони займають меншу її частку. 8 px — літера `text-12 font-bold` із
// запасом, 16 px — рядок.
type Panel = { width: number, height: number };

const NARROW: Panel = { width: 350, height: 290 };
const WIDE: Panel = { width: 728, height: 400 };
const LETTER = 8;
const LABEL_HEIGHT = 16;

// Ореол навколо кожної зірки і сяйво навколо підписаних: на скільки пікселів
// вони ширші за неї. Сяйво всіх зірок злилося б в одну пляму.
export const HALO = 4;
export const HALO_OPACITY = 0.18;
export const GLOW = 28;
const GLOW_OPACITY = 0.45;

export const YEAR_Y = 0.93;
export const FLOOR_Y = 0.88;
const FLOOR_FAR = -3;
const FLOOR_ROWS = 10;
const FLOOR_COLUMNS = 26;
// Далекий край підлоги меншає вдвічі, тож вона вдвічі ширша за панель.
const FLOOR_LEFT = -0.55;
const FLOOR_RIGHT = 1.55;

// Камера стоїть навпроти центра панелі й бачить рівно її висоту — 1.
export const CAMERA_FOV = 20;
export const CAMERA_DISTANCE = 0.5 / Math.tan((CAMERA_FOV / 2) * (Math.PI / 180));

// Де точку видно до першого повороту (частки панелі) і в скільки разів вона
// більша. Відношення сторін тут скорочується: відстань від центра множиться на
// те саме число по обох осях. Тест звіряє з камерою three.js.
export function project(point: MapPoint) {
    const scale = CAMERA_DISTANCE / (CAMERA_DISTANCE - point.z);

    return {
        x: 0.5 + (point.x - 0.5) * scale,
        y: 0.5 + (point.y - 0.5) * scale,
        scale
    };
}

// Сяйво гасне до краю S-кривою. `share` — частка його радіуса від центра.
export function glowOpacity(share: number) {
    const rest = 1 - Math.min(1, share);

    return GLOW_OPACITY * rest * rest * (3 - 2 * rest);
}

function range(count: number) {
    return Array.from({ length: count }, (_, index) => index);
}

// Сітка підлоги: лінії вглиб і впоперек.
export function floorLines(): { from: MapPoint, to: MapPoint }[] {
    const at = (x: number, z: number) => ({ x, y: FLOOR_Y, z });
    const width = FLOOR_RIGHT - FLOOR_LEFT;
    const depth = MAX_DEPTH - FLOOR_FAR;

    return [
        ...range(FLOOR_COLUMNS + 1).map(index => {
            const x = FLOOR_LEFT + (width * index) / FLOOR_COLUMNS;

            return { from: at(x, FLOOR_FAR), to: at(x, MAX_DEPTH) };
        }),
        ...range(FLOOR_ROWS + 1).map(index => {
            const z = FLOOR_FAR + (depth * index) / FLOOR_ROWS;

            return { from: at(FLOOR_LEFT, z), to: at(FLOOR_RIGHT, z) };
        })
    ];
}

function yearOf(date: string) {
    return Number(date.slice(0, 4));
}

// Час → частка ширини. Одна дата на всіх — посередині.
function timeScale(from: number, to: number) {
    return (time: number) => {
        if (from === to) {
            return 0.5;
        }

        const share = Math.min(1, Math.max(0, (time - from) / (to - from)));

        return LEFT + (RIGHT - LEFT) * share;
    };
}

function scoreScale(scores: number[]) {
    const low = Math.min(Math.floor(Math.min(...scores)), MAX_SCORE - MIN_SCORE_SPAN);
    const high = Math.max(Math.ceil(Math.max(...scores)), low + MIN_SCORE_SPAN);

    return (score: number) => BOTTOM - (BOTTOM - TOP) * ((score - low) / (high - low));
}

// 0, +1, −1, +2, −2 … кроків. Глибина нічого не означає — лише розводить
// тайтли одного року, щоб після повороту їх було видно окремо.
function depths(count: number) {
    const step = Math.min(DEPTH_STEP, MAX_DEPTH / Math.max(1, Math.floor(count / 2)));

    return range(count).map(index => (index === 0 ? 0 : Math.ceil(index / 2) * step * (index % 2 === 1 ? 1 : -1)));
}

// Місце назви: зсунута вліво на `x` своєї ширини, низ — над зіркою (`MapLabel`).
function labelBox(star: CareerStar, panel: Panel) {
    const { x, y, scale } = project(star);
    const width = Math.min(LABEL_MAX_WIDTH, (star.credit.card.title.length * LETTER) / panel.width);

    return { left: x - x * width, right: x + (1 - x) * width, bottom: y - (star.radius * scale) / panel.height };
}

function overlap(a: CareerStar, b: CareerStar, panel: Panel) {
    const one = labelBox(a, panel);
    const other = labelBox(b, panel);

    return one.left < other.right && other.left < one.right && Math.abs(one.bottom - other.bottom) < LABEL_HEIGHT / panel.height;
}

function pickLabels(stars: CareerStar[]) {
    const candidates = [ ...stars ].sort((a, b) => b.radius - a.radius).slice(0, LABEL_CANDIDATES);
    const labels: CareerStar[] = [];

    const add = (limit: number, panel: Panel) => {
        for (const star of candidates) {
            if (labels.length < limit && !labels.includes(star) && !labels.some(label => overlap(star, label, panel))) {
                labels.push(star);
            }
        }
    };

    add(MAX_NARROW_LABELS, NARROW);

    const narrowLabels = labels.length;

    add(MAX_LABELS, WIDE);

    return { labels, narrowLabels };
}

// Рік підписано посередині його тайтлів — 1 липня; крайні — у межах карти.
function pickYears(first: number, last: number, toX: (time: number) => number) {
    const count = Math.min(MAX_YEARS, last - first + 1);

    return range(count).map(index => {
        const year = count === 1 ? first : Math.round(first + ((last - first) * index) / (count - 1));

        return { year, x: toX(Date.UTC(year, 6, 1)) };
    });
}

// `null` — тайтлів з датою й оцінкою менше трьох: карту не показуємо.
export function careerMap(credits: Credit[]): CareerMap | null {
    const titles = credits
        .flatMap(credit => {
            const { date, score, voteCount } = credit.card;

            return date === null || score === null || !voteCount ? [] : [ { credit, date, score, voteCount } ];
        })
        .sort((a, b) => a.date.localeCompare(b.date));

    if (titles.length < MIN_STARS) {
        return null;
    }

    const first = titles[ 0 ]!.date;
    const last = titles.at(-1)!.date;
    const toX = timeScale(Date.parse(first), Date.parse(last));
    const toY = scoreScale(titles.map(({ score }) => score));
    const maxVotes = Math.max(...titles.map(({ voteCount }) => voteCount));
    const perYear = new Map<number, number>();

    for (const { date } of titles) {
        perYear.set(yearOf(date), (perYear.get(yearOf(date)) ?? 0) + 1);
    }

    // Тайтли вже впорядковані, тож глибини років просто йдуть поспіль.
    const z = [ ...perYear.values() ].flatMap(depths);

    const stars = titles.map(({ credit, date, score, voteCount }, index): CareerStar => ({
        credit,
        x: toX(Date.parse(date)),
        y: toY(score),
        z: z[ index ]!,
        // Від кореня: голосам пропорційна площа, а не радіус.
        radius: MIN_RADIUS + (MAX_RADIUS - MIN_RADIUS) * Math.sqrt(voteCount / maxVotes)
    }));

    const { labels, narrowLabels } = pickLabels(stars);

    return {
        stars,
        years: pickYears(yearOf(first), yearOf(last), toX),
        labels,
        narrowLabels,
        line: stars.filter(star => labels.includes(star))
    };
}
