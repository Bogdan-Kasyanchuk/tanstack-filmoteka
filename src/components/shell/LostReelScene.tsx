import { PerspectiveCamera, useCursor, useTexture } from '@react-three/drei';
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import {
    BallCollider,
    CuboidCollider,
    Physics,
    type RapierRigidBody,
    RigidBody,
    interactionGroups,
    useAfterPhysicsStep,
    useBeforePhysicsStep,
    useRapier,
    useRopeJoint
} from '@react-three/rapier';
import { useQuery } from '@tanstack/react-query';
import { type RefObject, createRef, useEffect, useEffectEvent, useRef, useState } from 'react';
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Plane, RepeatWrapping, SRGBColorSpace, type Texture, Vector3 } from 'three';

import { cameraFov } from '@/components/home/ringGeometry';
import { useRoundedPlane } from '@/components/scene/roundedPlane';
import SceneCanvas from '@/components/scene/SceneCanvas';
import { BG, PANEL, RAISED } from '@/components/scene/sceneColors';
import { useScene } from '@/components/scene/sceneContext';
import { breakpoints } from '@/lib/breakpoints';
import cn from '@/lib/cn';
import { useMediaQuery } from '@/lib/hooks/useMediaQuery';
import { tmdbTextureUrl } from '@/lib/tmdbImage';
import { getLocale } from '@/paraglide/runtime';
import { trendingQueryOptions } from '@/tmdb/lists';
import type { Card } from '@/tmdb/schemas/cards';

import {
    FILM_HOLE,
    FILM_VIEW,
    FILM_WIDTH,
    FRAME_RATIO,
    REEL_DESKTOP,
    REEL_MOBILE,
    type ReelFrame,
    type ReelKind,
    type ReelSize,
    dragVelocity,
    filmPoints,
    frameCenter,
    frameRotation,
    pointOnPlane
} from './reelLayout';

const SIZES: Record<ReelKind, ReelSize> = { desktop: REEL_DESKTOP, mobile: REEL_MOBILE };

// Стільки полотно з'являється (`transition-opacity` у `Scene`): фізика чекає,
// інакше постери рушили б ще за плоскою версією (D6).
const APPEARANCE = 0.25;

// Фізика (D4). Одиниця — 100 px, тож тяжіння — 2000 px/s².
const GRAVITY: [ number, number, number ] = [ 0, -20, 0 ];
const THICKNESS = 0.06;
const RESTITUTION = 0.35;
// Слизько: постери з'їжджають один з одного й лягають низько. З 0.6 купа на
// вузькому екрані через раз діставала до тексту.
const FRICTION = 0.1;
const CORNER = 0.08;
// Підлога — трохи вище за край блоку, стеля — високо над ним: є куди підкинути.
const FLOOR = 0.2;
const CEILING = 3;
// Половина товщини стін: тонку швидкий постер міг би проскочити.
const WALL = 2;
// Повернутий лише в площині екрана постер зберігає свій нахил і завжди видний;
// з вільним обертанням він лягав би ребром до глядача.
const IN_PLANE: [ boolean, boolean, boolean ] = [ false, false, true ];
// Скільки власного обертання лишається постерові в руці після кожного кроку.
const HELD_SPIN = 0.9;

const FILM_LINKS = 24;
const FILM_DAMPING = 3;
const FILM_FRICTION = 0.6;
const FILM_SEGMENTS = 120;
// Кулі завтовшки зі стрічку: на підлозі вона лежить краєм, а не серединою.
const FILM_RADIUS = 0.14;

// Хто з ким стикається. Плівка — лише зі стінами: постери падають перед нею.
const [ POSTERS, FILM, WALLS ] = [ 0, 1, 2 ];
const POSTER_GROUPS = interactionGroups([ POSTERS ], [ POSTERS, WALLS ]);
const FILM_GROUPS = interactionGroups([ FILM ], [ WALLS ]);
const WALL_GROUPS = interactionGroups([ WALLS ]);

type Box = {
    width: number,
    height: number
};

type Drag = {
    body: RapierRigidBody,
    pointerId: number,
    // Вказівник у пікселях полотна.
    pointer: { x: number, y: number },
    // Від вказівника до центра постера в момент, коли його взяли.
    offset: [ number, number ]
};

function Walls(props: { box: Box, depth: number }) {
    const halfWidth = props.box.width / 200;
    const halfHeight = props.box.height / 200;
    const floor = FLOOR - halfHeight;
    const ceiling = halfHeight + CEILING;
    const middle = (floor + ceiling) / 2;
    const reach = (ceiling - floor) / 2 + 2 * WALL;

    return (
        <RigidBody
            type="fixed"
            colliders={ false }
            collisionGroups={ WALL_GROUPS }
        >
            { [ floor - WALL, ceiling + WALL ].map(y => (
                <CuboidCollider
                    key={ y }
                    args={ [ halfWidth + 2 * WALL, WALL, props.depth + 2 * WALL ] }
                    position={ [ 0, y, 0 ] }
                    friction={ FRICTION }
                />
            )) }
            { [ -1, 1 ].map(side => (
                <CuboidCollider
                    key={ `x${ side }` }
                    args={ [ WALL, reach, props.depth + 2 * WALL ] }
                    position={ [ side * (halfWidth + WALL), middle, 0 ] }
                    friction={ 0 }
                />
            )) }
            { [ -1, 1 ].map(side => (
                <CuboidCollider
                    key={ `z${ side }` }
                    args={ [ halfWidth + 2 * WALL, reach, WALL ] }
                    position={ [ 0, middle, side * (props.depth + WALL) ] }
                    friction={ 0 }
                />
            )) }
        </RigidBody>
    );
}

type PosterProps = {
    frame: ReelFrame,
    // Де стоїть плоска рамка просто зараз.
    start: [ number, number, number ],
    // Немає — порожня рамка.
    texture: Texture | undefined,
    onGrab: (body: RapierRigidBody, event: ThreeEvent<PointerEvent>) => void,
    onHover: (hovered: boolean) => void
};

function Poster(props: PosterProps) {
    const body = useRef<RapierRigidBody>(null);
    const width = props.frame.width / 100;
    const height = width * FRAME_RATIO;
    const geometry = useRoundedPlane(width, height, CORNER);

    return (
        <RigidBody
            ref={ body }
            colliders={ false }
            position={ props.start }
            rotation={ frameRotation(props.frame) }
            enabledRotations={ IN_PLANE }
            ccd
        >
            <CuboidCollider
                args={ [ width / 2, height / 2, THICKNESS / 2 ] }
                restitution={ RESTITUTION }
                friction={ FRICTION }
                collisionGroups={ POSTER_GROUPS }
            />
            <mesh
                name="poster"
                geometry={ geometry }
                onPointerDown={ event => {
                    if (body.current) {
                        props.onGrab(body.current, event);
                    }
                } }
                onPointerOver={ event => {
                    event.stopPropagation();
                    props.onHover(true);
                } }
                onPointerOut={ () => {
                    props.onHover(false);
                } }
            >
                { /* Колір множиться на картинку: #ccc — це `brightness(.8)` дошки. */ }
                <meshBasicMaterial
                    map={ props.texture ?? null }
                    color={ props.texture ? '#cccccc' : PANEL }
                />
            </mesh>
        </RigidBody>
    );
}

// Один крок перфорації: отвір і проміжок по довжині, стрічка — по ширині. Далі
// текстура повторюється.
function filmTexture() {
    const width = FILM_HOLE.length + FILM_HOLE.gap;
    const data = new Uint8Array(width * FILM_WIDTH * 4);
    const film = new Color(RAISED).getStyle().match(/\d+/g)!.map(Number);
    const hole = new Color(BG).getStyle().match(/\d+/g)!.map(Number);

    for (let y = 0; y < FILM_WIDTH; y++) {
        for (let x = 0; x < width; x++) {
            const inside = x < FILM_HOLE.length && Math.abs(y + 0.5 - FILM_WIDTH / 2) <= FILM_HOLE.width / 2;

            data.set([ ...inside ? hole : film, 255 ], (y * width + x) * 4);
        }
    }

    const texture = new DataTexture(data, width, FILM_WIDTH);

    texture.colorSpace = SRGBColorSpace;
    texture.wrapS = RepeatWrapping;
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;

    return texture;
}

// Частки кривої, на яких лежать поперечні перерізи стрічки.
const FILM_SLICES = Array.from({ length: FILM_SEGMENTS + 1 }, (_, step) => step / FILM_SEGMENTS);

function filmGeometry() {
    const geometry = new BufferGeometry();
    const index: number[] = [];

    for (let slice = 0; slice < FILM_SLICES.length - 1; slice++) {
        const at = slice * 2;

        index.push(at, at + 1, at + 2, at + 2, at + 1, at + 3);
    }

    geometry.setAttribute('position', new BufferAttribute(new Float32Array(FILM_SLICES.length * 6), 3));
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(FILM_SLICES.length * 4), 2));
    geometry.setIndex(index);

    return geometry;
}

const point = new Vector3();
const tangent = new Vector3();

// Стрічка вздовж кривої. Плоска плівка намальована в полі 1000×600, розтягнутому
// на контейнер, разом із товщиною — тож і тут нормаль рахуємо в тому полі.
function layFilm(geometry: BufferGeometry, points: Vector3[], box: Box) {
    const curve = new CatmullRomCurve3(points);
    const scaleX = box.width / FILM_VIEW.width / 100;
    const scaleY = box.height / FILM_VIEW.height / 100;
    const position = geometry.getAttribute('position');

    FILM_SLICES.forEach((t, index) => {
        curve.getPoint(t, point);
        curve.getTangent(t, tangent);

        const length = Math.hypot(tangent.x / scaleX, tangent.y / scaleY) || 1;
        const acrossX = -tangent.y / scaleY / length * FILM_WIDTH / 2 * scaleX;
        const acrossY = tangent.x / scaleX / length * FILM_WIDTH / 2 * scaleY;

        position.setXYZ(index * 2, point.x + acrossX, point.y + acrossY, 0);
        position.setXYZ(index * 2 + 1, point.x - acrossX, point.y - acrossY, 0);
    });

    position.needsUpdate = true;
}

// Перфорація тримається плівки: місце отворів — з довжини в спокої.
function markFilm(geometry: BufferGeometry, points: Vector3[], box: Box) {
    const length = points.slice(1).reduce((sum, to, index) => {
        const from = points[ index ]!;

        return sum + Math.hypot(
            (to.x - from.x) * 100 * FILM_VIEW.width / box.width,
            (to.y - from.y) * 100 * FILM_VIEW.height / box.height
        );
    }, 0);
    const period = FILM_HOLE.length + FILM_HOLE.gap;
    const uv = geometry.getAttribute('uv');

    FILM_SLICES.forEach((t, index) => {
        uv.setXY(index * 2, t * length / period, 1);
        uv.setXY(index * 2 + 1, t * length / period, 0);
    });
}

type FilmLinkProps = {
    from: RefObject<RapierRigidBody | null>,
    to: RefObject<RapierRigidBody | null>,
    length: number
};

function FilmLink(props: FilmLinkProps) {
    useRopeJoint(props.from as RefObject<RapierRigidBody>, props.to as RefObject<RapierRigidBody>, [ [ 0, 0, 0 ], [ 0, 0, 0 ], props.length ]);

    return null;
}

// Плівка (D4): кулі на мотузках, краї закріплено — з вільними вона розтягнулася б
// у лінію. Вона помітно довша за проліт, тож середина лягає на підлогу. Малюється
// за постерами, обрізана краями контейнера, як і плоска (SVG).
function Film(props: { box: Box }) {
    const { rigidBodyStates } = useRapier();
    const [ film ] = useState(() => {
        const points = filmPoints(props.box, FILM_LINKS + 1).map(([ x, y ]) => new Vector3(x, y, 0));
        const geometry = filmGeometry();

        markFilm(geometry, points, props.box);
        layFilm(geometry, points, props.box);

        return {
            starts: points.map(start => start.toArray()),
            links: points.slice(1).map((to, index) => to.distanceTo(points[ index ]!)),
            bodies: points.map(() => createRef<RapierRigidBody>()),
            geometry,
            texture: filmTexture(),
            edges: [ 1, -1 ].map(side => new Plane(new Vector3(side, 0, 0), props.box.width / 200))
        };
    });

    useEffect(() => {
        return () => {
            film.geometry.dispose();
            film.texture.dispose();
        };
    }, [ film ]);

    // Місця — від об'єктів сцени, а не тіл: `Physics` згладжує їх між кроками.
    useFrame(() => {
        const points = film.bodies.flatMap(({ current }) => (
            current ? rigidBodyStates.get(current.handle)?.object.position ?? [] : []
        ));

        if (points.length === film.bodies.length) {
            layFilm(film.geometry, points, props.box);
        }
    });

    return (
        <>
            { film.starts.map((start, index) => (
                <RigidBody
                    key={ index }
                    ref={ film.bodies[ index ] }
                    name="film-point"
                    type={ index === 0 || index === FILM_LINKS ? 'fixed' : 'dynamic' }
                    colliders={ false }
                    position={ start }
                    linearDamping={ FILM_DAMPING }
                    // Інакше кулі довго котяться по підлозі, і спокою немає.
                    lockRotations
                >
                    <BallCollider
                        args={ [ FILM_RADIUS ] }
                        friction={ FILM_FRICTION }
                        collisionGroups={ FILM_GROUPS }
                    />
                </RigidBody>
            )) }
            { film.links.map((length, index) => (
                <FilmLink
                    key={ index }
                    from={ film.bodies[ index ]! }
                    to={ film.bodies[ index + 1 ]! }
                    length={ length }
                />
            )) }
            <mesh
                name="film"
                geometry={ film.geometry }
                renderOrder={ -1 }
                frustumCulled={ false }
            >
                <meshBasicMaterial
                    map={ film.texture }
                    clippingPlanes={ film.edges }
                    depthTest={ false }
                    depthWrite={ false }
                />
            </mesh>
        </>
    );
}

type ReelProps = Pick<ReelWorldProps, 'driftOf' | 'kind' | 'onRest'> & {
    textures: Texture[]
};

// Усе, що живе у світі фізики. Зі зміною розміру полотна монтується заново.
function Reel(props: ReelProps) {
    const size = SIZES[ props.kind ];
    const canvas = useThree(state => state.size);
    const element = useThree(state => state.gl.domElement);
    const invalidate = useThree(state => state.invalidate);
    const box = { width: canvas.width - 2 * size.margin, height: canvas.height };

    const [ starts ] = useState(() => size.frames.map((frame, index): [ number, number, number ] => {
        const [ x, y ] = frameCenter(frame, box);

        return [ x, y - props.driftOf(props.kind, index) / 100, 0 ];
    }));

    // Постер у руці. Дані — в ref, бо їх щокроку читає фізика; стан — для курсора.
    const drag = useRef<Drag>(null);
    const [ held, setHeld ] = useState(false);
    const [ hovered, setHovered ] = useState<number | null>(null);

    // Двічі, бо `useCursor` не помічає нової назви курсора, доки наведення те саме.
    useCursor(hovered !== null && !held, 'grab');
    useCursor(held, 'grabbing');

    // Що сцена востаннє сказала сторінці.
    const rested = useRef<boolean>(null);

    const report = (resting: boolean) => {
        if (rested.current !== resting) {
            rested.current = resting;
            props.onRest(resting);
        }
    };

    const onGrab = (body: RapierRigidBody, event: ThreeEvent<PointerEvent>) => {
        const { pointerId, isPrimary, button, offsetX, offsetY } = event.nativeEvent;

        // Промінь дістає всі постери на своєму шляху — беремо передній.
        event.stopPropagation();

        if (!isPrimary || button !== 0) {
            return;
        }

        const { x, y, z } = body.translation();
        const pointer = { x: offsetX, y: offsetY };
        const under = pointOnPlane(pointer, canvas, size.perspective, z);

        drag.current = { body, pointerId, pointer, offset: [ x - under[ 0 ], y - under[ 1 ] ] };
        element.setPointerCapture(pointerId);
        body.wakeUp();
        setHeld(true);
        report(false);
        invalidate();
    };

    // Далі постер летить сам: у нього лишається остання швидкість (D5).
    const release = useEffectEvent(() => {
        if (drag.current) {
            drag.current = null;
            setHeld(false);
        }
    });

    // Події DOM, а не мешів: палець виходить за постер, а `pointercancel` до мешів
    // не доходить. `lostpointercapture` приходить після обох кінців жесту.
    useEffect(() => {
        const onMove = (event: PointerEvent) => {
            if (drag.current?.pointerId === event.pointerId) {
                drag.current.pointer = { x: event.offsetX, y: event.offsetY };
            }
        };
        const onLost = (event: PointerEvent) => {
            if (drag.current?.pointerId === event.pointerId) {
                release();
            }
        };
        const onVisibility = () => {
            if (document.visibilityState === 'hidden') {
                release();
            }
        };
        // `touch-action` не знає, чи є під пальцем постер. `pointerdown` приходить
        // раніше, тож тут уже відомо, чи його взяли; повз — сторінка гортається.
        const onTouch = (event: TouchEvent) => {
            if (drag.current) {
                event.preventDefault();
            }
        };

        element.addEventListener('pointermove', onMove);
        element.addEventListener('lostpointercapture', onLost);
        element.addEventListener('touchstart', onTouch, { passive: false });
        document.addEventListener('visibilitychange', onVisibility);

        return () => {
            element.removeEventListener('pointermove', onMove);
            element.removeEventListener('lostpointercapture', onLost);
            element.removeEventListener('touchstart', onTouch);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, [ element ]);

    // Швидкість, а не місце: постер у руці далі стикається зі стінами й іншими.
    useBeforePhysicsStep(() => {
        if (!drag.current) {
            return;
        }

        const { body, pointer, offset } = drag.current;
        const position = body.translation();
        const [ x, y ] = pointOnPlane(pointer, canvas, size.perspective, position.z);

        body.setLinvel(dragVelocity([ x + offset[ 0 ], y + offset[ 1 ] ], position), true);
        body.setAngvel({ x: 0, y: 0, z: body.angvel().z * HELD_SPIN }, true);
    });

    // Rapier присипляє тіла, що зупинилися. Не лишилося жодного — кадри не потрібні.
    useAfterPhysicsStep(world => {
        let moving = false;

        world.forEachActiveRigidBody(() => {
            moving = true;
        });
        report(!moving);
    });

    return (
        <>
            <Walls
                box={ box }
                depth={ size.depth }
            />
            <Film box={ box } />
            { size.frames.map((frame, index) => (
                <Poster
                    key={ index }
                    frame={ frame }
                    start={ starts[ index ]! }
                    texture={ props.textures[ index ] }
                    onGrab={ onGrab }
                    onHover={ over => {
                        setHovered(current => {
                            if (over) {
                                return index;
                            }

                            return current === index ? null : current;
                        });
                    } }
                />
            )) }
        </>
    );
}

export type ReelWorldProps = LostReelSceneProps & {
    kind: ReelKind,
    // Адреси текстур, не більше ніж рамок.
    posters: string[]
};

// Вміст полотна — експорт для тестів. Текстури беремо тут, над фізикою: доки вони
// вантажаться, сцена не готова, а місця рамок ще не прочитано.
export function ReelWorld(props: ReelWorldProps) {
    const { perspective } = SIZES[ props.kind ];
    const { width, height } = useThree(state => state.size);
    const { frameloop } = useScene();
    const textures = useTexture(props.posters);
    const [ started, setStarted ] = useState(false);
    const shown = useRef(0);

    useFrame((_state, delta) => {
        if (started || frameloop !== 'always') {
            return;
        }

        shown.current += delta;

        if (shown.current >= APPEARANCE) {
            setStarted(true);
        }
    });

    return (
        <>
            <PerspectiveCamera
                position={ [ 0, 0, perspective ] }
                fov={ cameraFov(height, perspective) }
                makeDefault
            />
            <Physics
                // Інша ширина — інші стіни й рамки: простіше почати спочатку.
                key={ `${ width }x${ height }` }
                gravity={ GRAVITY }
                paused={ !started }
            >
                <Reel
                    kind={ props.kind }
                    textures={ textures }
                    driftOf={ props.driftOf }
                    onRest={ props.onRest }
                />
            </Physics>
        </>
    );
}

function posterUrls(cards: Card[], count: number) {
    return cards
        .flatMap(card => (card.media !== 'person' && card.posterPath ? [ tmdbTextureUrl('poster', card.posterPath, 342) ] : []))
        .slice(0, count);
}

export type LostReelSceneProps = {
    // На скільки пікселів `drift` зсунув плоску рамку: сцена починає з того
    // самого місця, інакше під час заміни було б видно дві рамки.
    driftOf: (kind: ReelKind, index: number) => number,
    // Усе зупинилося (`true`) або знову рухається (`false`).
    onRest: (resting: boolean) => void
};

// Постери трендів дня, що падають на сторінці 404 (3d-404-lost-reel; spec
// app-shell). Плоска версія — `ReelBackdrop`, спільні числа — `reelLayout.ts`.
//
// - Доки тренди вантажаться, полотна немає — видно плоску версію; не
//   завантажилися — падають порожні рамки (D7).
// - Полотно ширше за контейнер на `margin` з кожного боку: кут нахиленого
//   постера ближчий до камери й виступає за стіну.
export default function LostReelScene(props: LostReelSceneProps) {
    const kind = useMediaQuery(`(min-width: ${ breakpoints.md }px)`) ? 'desktop' : 'mobile';
    const trends = useQuery(trendingQueryOptions({ type: 'all', time: 'day', page: 1, locale: getLocale() }));

    if (trends.isPending) {
        return null;
    }

    return (
        <div
            className={
                cn([
                    'absolute inset-0',
                    'md:-inset-x-5 md:mx-auto md:max-w-340'
                ])
            }
        >
            <SceneCanvas
                // Плівку обрізано краями контейнера (`clippingPlanes`).
                gl={ { localClippingEnabled: true } }
                resize={ { debounce: 200 } }
                className="select-none"
            >
                <ReelWorld
                    kind={ kind }
                    posters={ posterUrls(trends.data?.results ?? [], SIZES[ kind ].frames.length) }
                    driftOf={ props.driftOf }
                    onRest={ props.onRest }
                />
            </SceneCanvas>
        </div>
    );
}
