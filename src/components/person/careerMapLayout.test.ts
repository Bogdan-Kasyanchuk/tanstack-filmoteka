// Тест до бандла не потрапляє, а `project` має сенс лише поруч зі справжньою камерою.
// eslint-disable-next-line @typescript-eslint/no-restricted-imports
import { PerspectiveCamera, Vector3 } from 'three';
import { beforeAll, describe, expect, test, vi } from 'vitest';

import { loadPerson } from '@/tmdb/person.server';

import {
    CAMERA_DISTANCE,
    CAMERA_FOV,
    type CareerMap,
    type CareerStar,
    FLOOR_Y,
    MAX_DEPTH,
    careerMap,
    floorLines,
    project
} from './careerMapLayout';
import { type Credit, filmographyGroups } from './filmographyGroups';

// spec person-page «Career map»; 3d-person-constellation, D1, D2, D8.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

let acting: Credit[];
let production: Credit[];

beforeAll(async () => {
    const groups = filmographyGroups(await loadPerson({ id: 17288, locale: 'en' }));

    acting = groups[ 0 ]!.credits;
    production = groups[ 1 ]!.credits;
});

type Facts = { date?: string | null, score?: number | null, voteCount?: number };

// Тайтли з потрібними датою, оцінкою й голосами — решта з фікстури.
function credits(...facts: Facts[]): Credit[] {
    return facts.map((fact, index) => ({
        ...acting[ 0 ]!,
        card: { ...acting[ 0 ]!.card, key: `movie-${ index }`, id: index, date: `20${ 10 + index }-06-01`, score: 7, voteCount: 100, ...fact }
    }));
}

function mapOf(list: Credit[]): CareerMap {
    const map = careerMap(list);

    expect(map).not.toBeNull();

    return map!;
}

function star(map: CareerMap, id: number) {
    return map.stars.find(({ credit }) => credit.card.id === id)!;
}

describe('stars', () => {
    test('Michael Fassbender: 75 in Acting, 11 in Production', () => {
        expect(mapOf(acting).stars).toHaveLength(75);
        expect(mapOf(production).stars).toHaveLength(11);
    });

    test('from the oldest at 8% to the newest at 92%', () => {
        const { stars } = mapOf(acting);
        const dates = stars.map(({ credit }) => credit.card.date!);

        expect(dates).toEqual(dates.toSorted());
        expect(stars[ 0 ]!.x).toBeCloseTo(0.08);
        expect(stars.at(-1)!.x).toBeCloseTo(0.92);
    });

    test('the day counts, not only the year', () => {
        const map = mapOf(credits({ date: '2020-01-01' }, { date: '2020-07-01' }, { date: '2020-12-31' }));

        expect(star(map, 1).x).toBeCloseTo(0.5, 1);
    });

    test('a better score is higher; the bounds are whole scores around the department', () => {
        const map = mapOf(credits({ score: 5.4 }, { score: 6.5 }, { score: 7.2 }));

        // Межі 5…8 — на 75 % і 20 % висоти.
        expect(star(map, 0).y).toBeCloseTo(0.75 - 0.55 * (0.4 / 3));
        expect(star(map, 1).y).toBeCloseTo(0.75 - 0.55 * (1.5 / 3));
        expect(star(map, 2).y).toBeCloseTo(0.75 - 0.55 * (2.2 / 3));
    });

    test('close scores: the bounds are at least two points apart', () => {
        const map = mapOf(credits({ score: 7.1 }, { score: 7.2 }, { score: 7.9 }));

        expect(star(map, 0).y - star(map, 2).y).toBeCloseTo(0.55 * 0.4);
    });

    test('four times the votes — twice the growth of the radius', () => {
        const map = mapOf(credits({ voteCount: 1000 }, { voteCount: 250 }, { voteCount: 1 }));

        expect(star(map, 0).radius).toBeCloseTo(10);
        expect(star(map, 0).radius - 4.5).toBeCloseTo(2 * (star(map, 1).radius - 4.5));
        expect(star(map, 2).radius).toBeGreaterThan(4.5);
    });

    test('titles of one year are at different depths, within the bounds', () => {
        const { stars: all } = mapOf(acting);
        const yearOf = ({ credit }: CareerStar) => credit.card.date!.slice(0, 4);

        for (const year of new Set(all.map(yearOf))) {
            const stars = all.filter(star => yearOf(star) === year);

            expect(new Set(stars.map(({ z }) => z.toFixed(4))).size).toBe(stars.length);
            expect(stars[ 0 ]!.z).toBe(0);
        }

        const crowded = mapOf(credits(...Array.from({ length: 40 }, () => ({ date: '2020-05-05' })))).stars.map(({ z }) => z);

        expect(new Set(crowded.map(z => z.toFixed(4))).size).toBe(40);
        expect(Math.max(...crowded.map(Math.abs))).toBeLessThanOrEqual(MAX_DEPTH + 1e-9);
    });

    test('no date or no votes — no star', () => {
        const map = mapOf(credits({}, {}, {}, { date: null }, { score: null, voteCount: 0 }));

        expect(map.stars.map(({ credit }) => credit.card.id)).toEqual([ 0, 1, 2 ]);
    });

    test('fewer than three stars — no map', () => {
        expect(careerMap(credits({}, {}))).toBeNull();
        expect(careerMap(credits({}, {}, { date: null }))).toBeNull();
        expect(careerMap([])).toBeNull();
    });

    test('one date and one score: in the middle, no NaN', () => {
        const map = mapOf(credits(...Array.from({ length: 3 }, () => ({ date: '2020-05-05', score: 10 }))));

        for (const { x, y, z, radius } of map.stars) {
            expect(x).toBe(0.5);
            expect([ y, z, radius ].every(Number.isFinite)).toBe(true);
            expect(y).toBeCloseTo(0.2);
        }

        expect(map.years).toEqual([ { year: 2020, x: 0.5 } ]);
    });
});

describe('labels, line and years', () => {
    test('up to six titles with the most votes, none too close to another', () => {
        for (const list of [ acting, production ]) {
            const { labels, narrowLabels } = mapOf(list);

            expect(labels.length).toBeGreaterThan(2);
            expect(labels.length).toBeLessThanOrEqual(6);

            expect(narrowLabels).toBeLessThanOrEqual(4);

            // Межі назви на панелі: 8 px на літеру, не ширше за чверть.
            const box = (label: CareerStar, width: number, height: number) => {
                const { x, y } = project(label);
                const size = Math.min(label.credit.card.title.length * 8, width / 4);

                return { left: x * (width - size), right: x * (width - size) + size, bottom: y * height - label.radius, top: y * height - label.radius - 16 };
            };

            for (const [ width, height ] of [ [ 350, 290 ], [ 728, 400 ], [ 1240, 400 ] ] as const) {
                const shown = width === 350 ? labels.slice(0, narrowLabels) : labels;

                shown.forEach((one, index) => {
                    for (const other of shown.slice(index + 1)) {
                        const a = box(one, width, height);
                        const b = box(other, width, height);

                        expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
                    }
                });
            }
        }
    });

    test('the title with the most votes always has a label', () => {
        expect(mapOf(acting).labels[ 0 ]!.credit.card.title).toBe('Inglourious Basterds');
    });

    test('a short title may stand closer than a long one', () => {
        // «300» — третій за голосами й неподалік від першого.
        expect(mapOf(acting).labels.map(({ credit }) => credit.card.title)).toContain('300');
    });

    test('a wide map has room for more labels', () => {
        const { labels, narrowLabels } = mapOf(acting);

        expect(labels.slice(narrowLabels).map(({ credit }) => credit.card.title)).toContain('X-Men: Days of Future Past');
    });

    test('labels are only for the twenty most voted titles', () => {
        const map = mapOf(acting);
        const twentieth = map.stars.map(({ credit }) => credit.card.voteCount!).toSorted((a, b) => b - a)[ 19 ]!;

        expect(map.labels.every(({ credit }) => credit.card.voteCount! >= twentieth)).toBe(true);
    });

    test('the line joins the same titles by date', () => {
        const { labels, line } = mapOf(acting);
        const dates = line.map(({ credit }) => credit.card.date!);

        expect(dates).toEqual(dates.toSorted());
        expect(new Set(line)).toEqual(new Set(labels));
    });

    test.each([
        [ '2001-09-09', '2026-05-01', [ 2001, 2007, 2014, 2020, 2026 ] ],
        [ '2018-12-31', '2020-01-01', [ 2018, 2019, 2020 ] ],
        [ '2019-12-31', '2020-01-01', [ 2019, 2020 ] ]
    ])('years between %s and %s', (from, to, expected) => {
        const { years } = mapOf(credits({ date: from }, { date: from }, { date: to }));

        expect(years.map(({ year }) => year)).toEqual(expected);
        expect(years[ 0 ]!.x).toBeGreaterThanOrEqual(0.08);
        expect(years.at(-1)!.x).toBeLessThanOrEqual(0.92);
        expect(years.map(({ x }) => x)).toEqual(years.map(({ x }) => x).toSorted((a, b) => a - b));
    });

    test('a year is in the middle of its titles', () => {
        const { stars, years } = mapOf(credits({ date: '2018-01-01' }, { date: '2019-07-02' }, { date: '2020-12-31' }));

        expect(years[ 1 ]!.x).toBeCloseTo(stars[ 1 ]!.x, 2);
    });
});

describe('the same places as in the scene', () => {
    // Ті самі перетворення, що в сцені: висота панелі — 1, центр — нуль.
    test.each([ [ 350, 290 ], [ 1240, 400 ] ])('project() is what the camera sees at %i × %i', (width, height) => {
        const aspect = width / height;
        const camera = new PerspectiveCamera(CAMERA_FOV, aspect, 0.1, 20);

        camera.position.z = CAMERA_DISTANCE;
        camera.updateMatrixWorld();

        const points = [ ...mapOf(acting).stars, ...floorLines().flatMap(({ from, to }) => [ from, to ]) ];

        for (const point of points) {
            const seen = new Vector3((point.x - 0.5) * aspect, 0.5 - point.y, point.z).project(camera);
            const flat = project(point);

            expect(flat.x).toBeCloseTo((seen.x + 1) / 2);
            expect(flat.y).toBeCloseTo((1 - seen.y) / 2);
        }
    });

    test('closer is bigger', () => {
        expect(project({ x: 0.5, y: 0.5, z: 0 }).scale).toBe(1);
        expect(project({ x: 0.5, y: 0.5, z: MAX_DEPTH }).scale).toBeGreaterThan(1);
    });

    test('the floor is under all the stars and reaches both sides', () => {
        const lines = floorLines();
        const ends = lines.flatMap(({ from, to }) => [ from, to ]);

        expect(ends.every(({ y }) => y === FLOOR_Y)).toBe(true);
        expect(Math.max(...mapOf(acting).stars.map(({ y }) => y))).toBeLessThan(FLOOR_Y);
        expect(Math.min(...ends.map(end => project(end).x))).toBeLessThanOrEqual(0);
        expect(Math.max(...ends.map(end => project(end).x))).toBeGreaterThanOrEqual(1);
    });
});
