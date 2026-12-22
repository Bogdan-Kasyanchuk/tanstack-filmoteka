import { Html, Line, OrbitControls, useCursor } from '@react-three/drei';
import { type ThreeElements, type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type Camera, DataTexture, type InstancedMesh, LinearFilter, MathUtils, Matrix4, Vector3 } from 'three';

import SceneCanvas from '@/components/scene/SceneCanvas';
import { LAMP } from '@/components/scene/sceneColors';
import { useScene } from '@/components/scene/sceneContext';

import {
    CAMERA_DISTANCE,
    CAMERA_FOV,
    type CareerMap,
    type CareerStar,
    GLOW,
    HALO,
    HALO_OPACITY,
    LABEL_MAX_WIDTH,
    type MapPoint,
    YEAR_Y,
    floorLines,
    glowOpacity
} from './careerMapLayout';
import type { Credit } from './filmographyGroups';
import { MapLabel, MapYear } from './MapText';
import StarTooltip from './StarTooltip';

// Камера не сягає далі за край підлоги навіть після повороту.
const CAMERA = { position: [ 0, 0, CAMERA_DISTANCE ] as const, fov: CAMERA_FOV, near: 0.1, far: 20 };

// Межі повороту (D5): зірки видно спереду й не з-під підлоги.
const MAX_AZIMUTH = MathUtils.degToRad(35);
const MIN_POLAR = MathUtils.degToRad(60);
const MAX_POLAR = MathUtils.degToRad(90);
const ROTATE_SPEED = 0.4;

// У зірку 9 px завширшки не влучити ні пальцем, ні курсором.
const HIT_RADIUS = 12;
// Натискання, що зсунулося далі, — перетягування, а не клік.
const DRAG = 8;

// Підказка — над усіма підписами. Панель `isolate`, тож далі за неї це не йде.
const LABELS_Z: [ number, number ] = [ 10, 0 ];
const TOOLTIP_Z: [ number, number ] = [ 20, 11 ];

const FLOOR = floorLines();

type Position = [ number, number, number ];

// Частки панелі → сцена: висота панелі — 1, центр — нуль.
function toWorld(point: MapPoint, aspect: number): Position {
    return [ (point.x - 0.5) * aspect, 0.5 - point.y, point.z ];
}

function usePanel() {
    const size = useThree(state => state.size);

    return { width: size.width, height: size.height, aspect: size.width / size.height };
}

type LayerProps = Omit<ThreeElements[ 'instancedMesh' ], 'args' | 'ref'> & {
    stars: CareerStar[],
    // Радіус кулі в пікселях.
    radiusOf: (star: CareerStar) => number,
    children: ReactNode
};

// Куля на кожну зірку одним викликом малювання (D4): їх бувають сотні. Місця —
// матрицями, повз React, тож кадр просимо самі.
function StarLayer(props: LayerProps) {
    const { stars, radiusOf, children, ...mesh } = props;
    const ref = useRef<InstancedMesh>(null);
    const { height, aspect } = usePanel();
    const invalidate = useThree(state => state.invalidate);

    useLayoutEffect(() => {
        const layer = ref.current;

        if (!layer) {
            return;
        }

        const matrix = new Matrix4();

        stars.forEach((star, index) => {
            const radius = radiusOf(star) / height;

            matrix.makeScale(radius, radius, radius).setPosition(...toWorld(star, aspect));
            layer.setMatrixAt(index, matrix);
        });

        layer.instanceMatrix.needsUpdate = true;
        // three.js рахує її раз: зі старою промінь не влучав би в нові місця.
        layer.computeBoundingSphere();
        invalidate();
    }, [ stars, radiusOf, height, aspect, invalidate ]);

    return (
        <instancedMesh
            { ...mesh }
            // Кількість примірників меш дістає лише під час створення.
            key={ stars.length }
            ref={ ref }
            args={ [ undefined, undefined, stars.length ] }
        >
            <sphereGeometry args={ [ 1, 20, 14 ] } />
            { children }
        </instancedMesh>
    );
}

const coreRadius = (star: CareerStar) => star.radius;
const haloRadius = (star: CareerStar) => star.radius + HALO;
const hitRadius = (star: CareerStar) => Math.max(HIT_RADIUS, star.radius + HALO);

const GLOW_PIXELS = 64;

// Біла пляма, що гасне до краю так само, як градієнт плоскої карти.
function glowTexture() {
    const center = (GLOW_PIXELS - 1) / 2;
    const data = new Uint8Array(4 * GLOW_PIXELS * GLOW_PIXELS).fill(255);

    for (let index = 0; index < GLOW_PIXELS * GLOW_PIXELS; index++) {
        const x = (index % GLOW_PIXELS) - center;
        const y = Math.floor(index / GLOW_PIXELS) - center;

        data[ 4 * index + 3 ] = Math.round(255 * glowOpacity(Math.hypot(x, y) / center));
    }

    const texture = new DataTexture(data, GLOW_PIXELS, GLOW_PIXELS);

    texture.magFilter = LinearFilter;
    texture.minFilter = LinearFilter;
    texture.needsUpdate = true;

    return texture;
}

// Сяйво підписаних зірок. Їх не більше шести, тож спрайти: вони самі
// повертаються до камери.
function Glow(props: { stars: CareerStar[] }) {
    const { height, aspect } = usePanel();
    const [ texture ] = useState(glowTexture);

    useEffect(() => {
        return () => {
            texture.dispose();
        };
    }, [ texture ]);

    return props.stars.map(star => (
        <sprite
            key={ star.credit.card.key }
            position={ toWorld(star, aspect) }
            scale={ (2 * (star.radius + GLOW)) / height }
        >
            <spriteMaterial
                map={ texture }
                color={ LAMP }
                depthWrite={ false }
                transparent
            />
        </sprite>
    ));
}

function Floor() {
    const { aspect } = usePanel();
    const points = new Float32Array(FLOOR.flatMap(({ from, to }) => [ ...toWorld(from, aspect), ...toWorld(to, aspect) ]));

    return (
        <lineSegments frustumCulled={ false }>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    args={ [ points, 3 ] }
                />
            </bufferGeometry>
            <lineBasicMaterial
                color="white"
                opacity={ 0.07 }
                depthWrite={ false }
                transparent
            />
        </lineSegments>
    );
}

type MapHtmlProps = {
    position: Position,
    zIndexRange: [ number, number ],
    className?: string,
    wrapperClass?: string,
    children: ReactNode
};

// `Html` з drei у контейнері полотна. Без `portal` він бере той, що слухає
// події, а fiber називає його вже після монтування: `Html` тоді перестворював
// би свій корінь React посеред рендеру, і один з підписів губився.
function MapHtml(props: MapHtmlProps) {
    const canvas = useThree(state => state.gl.domElement);
    const [ portal ] = useState(() => ({ current: canvas.parentElement! }));

    return (
        <Html
            { ...props }
            portal={ portal }
        />
    );
}

// Пунктир між підписаними й самі підписи. Вони — HTML біля своїх точок, тож
// їдуть разом зі сценою.
function Texts(props: { map: CareerMap }) {
    const { width, height, aspect } = usePanel();
    const { labels, narrowLabels, line, years } = props.map;

    return (
        <>
            <Line
                points={ line.map(star => toWorld(star, aspect)) }
                color="white"
                opacity={ 0.22 }
                lineWidth={ 1.5 }
                dashSize={ 4 / height }
                gapSize={ 6 / height }
                depthWrite={ false }
                dashed
                transparent
            />
            { labels.map((star, index) => (
                <MapHtml
                    key={ star.credit.card.key }
                    position={ toWorld(star, aspect) }
                    zIndexRange={ LABELS_Z }
                    className="pointer-events-none"
                >
                    <MapLabel
                        star={ star }
                        wideOnly={ index >= narrowLabels }
                        style={ { maxWidth: width * LABEL_MAX_WIDTH } }
                    />
                </MapHtml>
            )) }
            { years.map(({ year, x }) => (
                <MapHtml
                    key={ year }
                    position={ toWorld({ x, y: YEAR_Y, z: 0 }, aspect) }
                    zIndexRange={ LABELS_Z }
                    className="pointer-events-none"
                >
                    <MapYear year={ year } />
                </MapHtml>
            )) }
        </>
    );
}

// Де точку видно зараз, після повороту: частки ширини й висоти панелі.
function screenPoint(position: Position, camera: Camera) {
    const { x, y } = new Vector3(...position).project(camera);

    return { x: (x + 1) / 2, y: (1 - y) / 2 };
}

type ActiveStarProps = {
    star: CareerStar,
    onOpen?: () => void
};

// Кільце навколо зірки й підказка. Її бік залежить від того, де зірка на екрані,
// тож після повороту рахуємо його знову.
function ActiveStar(props: ActiveStarProps) {
    const { width, aspect } = usePanel();
    const position = toWorld(props.star, aspect);
    const camera = useThree(state => state.camera);
    const [ at, setAt ] = useState(() => screenPoint(position, camera));

    useFrame(state => {
        const next = screenPoint(position, state.camera);

        if (Math.abs(next.x - at.x) + Math.abs(next.y - at.y) > 0.005) {
            setAt(next);
        }
    });

    return (
        <MapHtml
            position={ position }
            zIndexRange={ TOOLTIP_Z }
            // Свій `z-index` `Html` ставить лише в першому кадрі, а до нього
            // підписи були б поверх підказки.
            wrapperClass="z-20"
        >
            <span className="pointer-events-none absolute size-8 -translate-1/2 rounded-full ring-2 ring-white/90 ring-inset" />
            <StarTooltip
                credit={ props.star.credit }
                at={ at }
                panelWidth={ width }
                onOpen={ props.onOpen }
            />
        </MapHtml>
    );
}

export type CareerStarsProps = {
    map: CareerMap,
    onOpen: (credit: Credit) => void
};

// Зірки, лінія, підписи й підказка без полотна — експорт для тестів.
//
// Миша: наведення — підказка, клік — сторінка тайтлу. Палець: перший дотик —
// підказка, другий по тій самій зірці чи по підказці — сторінка (D7).
export function CareerStars(props: CareerStarsProps) {
    const { map, onOpen } = props;
    const [ active, setActive ] = useState<{ key: string, touch: boolean } | null>(null);
    const pointerType = useRef('mouse');
    const { aspect } = usePanel();
    // Після зміни відділу такої зірки може вже не бути.
    const star = map.stars.find(({ credit }) => credit.card.key === active?.key);

    useCursor(star !== undefined && active?.touch === false);

    // Промінь пробиває карту наскрізь і зачіпає сусідів: беремо зірку, до центра
    // якої він найближче, а не ту, що ближче до камери.
    const nearest = (event: ThreeEvent<PointerEvent> | ThreeEvent<MouseEvent>) => {
        const distance = (index: number) => event.ray.distanceSqToPoint(new Vector3(...toWorld(map.stars[ index ]!, aspect)));
        const hits = event.intersections.flatMap(({ instanceId }) => (instanceId === undefined ? [] : [ instanceId ]));

        return map.stars[ hits.reduce((best, index) => (distance(index) < distance(best) ? index : best)) ]!;
    };

    const onHover = (event: ThreeEvent<PointerEvent>) => {
        // Палець не наводиться, а натиснута кнопка — це перетягування.
        if (event.pointerType === 'mouse' && event.buttons === 0) {
            setActive({ key: nearest(event).credit.card.key, touch: false });
        }
    };

    const onClick = (event: ThreeEvent<MouseEvent>) => {
        // Обробник кличуть для кожної зачепленої зірки — досить одного разу.
        event.stopPropagation();

        if (event.delta > DRAG) {
            return;
        }

        const target = nearest(event);

        if (pointerType.current === 'mouse' || target === star) {
            onOpen(target.credit);
        } else {
            setActive({ key: target.credit.card.key, touch: true });
        }
    };

    return (
        <>
            <Glow stars={ map.labels } />
            <StarLayer
                name="core"
                stars={ map.stars }
                radiusOf={ coreRadius }
            >
                <meshBasicMaterial color={ LAMP } />
            </StarLayer>
            <StarLayer
                name="halo"
                stars={ map.stars }
                radiusOf={ haloRadius }
            >
                <meshBasicMaterial
                    color={ LAMP }
                    opacity={ HALO_OPACITY }
                    depthWrite={ false }
                    transparent
                />
            </StarLayer>
            <StarLayer
                name="hit"
                stars={ map.stars }
                radiusOf={ hitRadius }
                onPointerDown={ event => {
                    pointerType.current = event.pointerType;
                } }
                onPointerMove={ onHover }
                onPointerOut={ event => {
                    if (event.pointerType === 'mouse') {
                        setActive(null);
                    }
                } }
                onPointerMissed={ () => {
                    setActive(null);
                } }
                onClick={ onClick }
            >
                <meshBasicMaterial
                    colorWrite={ false }
                    depthWrite={ false }
                />
            </StarLayer>
            <Texts map={ map } />
            { star ? (
                <ActiveStar
                    key={ star.credit.card.key }
                    star={ star }
                    onOpen={ active?.touch ? () => {
                        onOpen(star.credit);
                    } : undefined }
                />
            ) : null }
        </>
    );
}

// Карта кар'єри в 3D (зміна 3d-person-constellation; spec person-page «Career
// map gestures»). Плоска версія — `CareerMapFlat`, з тими самими місцями
// (`careerMapLayout.ts`). Лише для `<Scene still>`: сама вона не рухається.
//
// `OrbitControls` ставить полотну `touch-action: none` просто в `style`, і карта
// не давала б гортати сторінку пальцем — звідси `!`. На вертикальний рух браузер
// шле `pointercancel`, і керування відпускає карту.
export default function CareerMapScene(props: CareerStarsProps) {
    const { reducedMotion } = useScene();

    return (
        <SceneCanvas
            camera={ CAMERA }
            className="touch-pan-y! touch-pinch-zoom! select-none"
        >
            <Floor />
            <CareerStars { ...props } />
            <OrbitControls
                enableZoom={ false }
                enablePan={ false }
                enableDamping={ !reducedMotion }
                rotateSpeed={ ROTATE_SPEED }
                minAzimuthAngle={ -MAX_AZIMUTH }
                maxAzimuthAngle={ MAX_AZIMUTH }
                minPolarAngle={ MIN_POLAR }
                maxPolarAngle={ MAX_POLAR }
            />
        </SceneCanvas>
    );
}
