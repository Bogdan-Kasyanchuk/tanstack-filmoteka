import { PerspectiveCamera, useCursor, useTexture } from '@react-three/drei';
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { DoubleSide, type Group, MathUtils, type Mesh, type MeshBasicMaterial, Object3D, Shape, ShapeGeometry } from 'three';

import SceneCanvas from '@/components/scene/SceneCanvas';
import { BEAM, LAMP, PANEL } from '@/components/scene/sceneColors';
import { useScene } from '@/components/scene/sceneContext';
import { breakpoints } from '@/lib/breakpoints';
import cn from '@/lib/cn';
import { useMediaQuery } from '@/lib/hooks/useMediaQuery';
import { useRingDrag } from '@/lib/hooks/useRingDrag';
import { mod } from '@/lib/mod';
import { tmdbTextureUrl } from '@/lib/tmdbImage';
import type { HeroItem } from '@/tmdb/schemas/hero';

import { RING_DESKTOP, RING_MOBILE, type RingSize, cameraFov, frameOpacity, ringPosition, ringStepWidth, slotDelta } from './ringGeometry';
import { RING_SLOTS, ringSlots } from './ringSlots';

// Заокруглення постера (`rounded-12`) і товщина рамки, як у CSS-кільці.
const CORNER = 0.12;
const FRAME = 0.02;
// Рамка — за самим постером, але перед усім, що позаду.
const FRAME_Z = -0.01;
// Нахил кільця. У CSS це `rotateX(-8deg)`: там вісь Y дивиться вниз.
const TILT = MathUtils.degToRad(8);
// Похитування — як `animate-sway`: 6 s туди, 6 назад.
const SWAY = MathUtils.degToRad(5);
const SWAY_PERIOD = 12;
// Наскільки швидко кільце наздоганяє ціль: за 0.8 s (стільки триває перехід у
// CSS-кільці) лишається менше 2 % шляху.
const TURN_SPEED = 5;
// Світло (D6): розсіяне лишає бічні постери в тіні, як `brightness-45` у
// CSS-кільці, а разом із прожектором передній має свою звичайну яскравість.
const AMBIENT = 0.6;
const SPOT = 3.85;

function posterUrl(item: HeroItem | undefined) {
    return item?.posterPath ? tmdbTextureUrl('poster', item.posterPath, 342) : null;
}

// Прямокутник із заокругленими кутами й центром у нулі. `ShapeGeometry` бере за
// UV самі координати — перераховуємо їх у 0…1, щоб картинка лягла на весь постер.
function roundedPlane(width: number, height: number, radius: number) {
    const right = width / 2;
    const top = height / 2;
    const shape = new Shape();

    shape.absarc(right - radius, top - radius, radius, 0, Math.PI / 2);
    shape.absarc(radius - right, top - radius, radius, Math.PI / 2, Math.PI);
    shape.absarc(radius - right, radius - top, radius, Math.PI, 1.5 * Math.PI);
    shape.absarc(right - radius, radius - top, radius, 1.5 * Math.PI, 2 * Math.PI);

    const geometry = new ShapeGeometry(shape, 8);
    const uv = geometry.getAttribute('uv');

    for (let index = 0; index < uv.count; index++) {
        uv.setXY(index, uv.getX(index) / width + 0.5, uv.getY(index) / height + 0.5);
    }

    return geometry;
}

// Одна площина на всі постери. Створено не fiber'ом, тож і звільняємо самі.
function useRoundedPlane(width: number, height: number, radius: number) {
    const geometry = useMemo(() => roundedPlane(width, height, radius), [ width, height, radius ]);

    useEffect(() => {
        return () => {
            geometry.dispose();
        };
    }, [ geometry ]);

    return geometry;
}

type PosterPlaneProps = {
    geometry: ShapeGeometry,
    url: string
};

// `Lambert`: відблисків не треба, а він дешевший за `Standard`. `DoubleSide`:
// задні постери видно зі спини, як і в CSS-кільці.
function PosterPlane(props: PosterPlaneProps) {
    const texture = useTexture(props.url);

    return (
        <mesh
            name="poster"
            geometry={ props.geometry }
        >
            <meshLambertMaterial
                map={ texture }
                side={ DoubleSide }
            />
        </mesh>
    );
}

// Фільм без постера або постер, що вантажиться.
function DarkPlane(props: { geometry: ShapeGeometry }) {
    return (
        <mesh
            name="poster"
            geometry={ props.geometry }
        >
            <meshLambertMaterial
                color={ PANEL }
                side={ DoubleSide }
            />
        </mesh>
    );
}

type RingPosterProps = {
    item: HeroItem | undefined,
    slot: number,
    // Скільки слотів у кільці.
    count: number,
    // Позиція каруселі — та сама, що в кільця.
    position: number,
    radius: number,
    geometry: ShapeGeometry,
    frameGeometry: ShapeGeometry,
    onMove: (delta: number) => void,
    onOpen: () => void
};

// Постер на своєму місці в кільці. Власний `<Suspense>` — щоб новий фільм, доки
// вантажиться його картинка, не ховав усе кільце (3d-home-poster-ring, D4).
function RingPoster(props: RingPosterProps) {
    const { x, z, angle } = ringPosition(props.slot, props.count, props.radius);
    const url = posterUrl(props.item);
    const [ hovered, setHovered ] = useState(false);

    useCursor(hovered);

    // Передній відкриває фільм, решта стає наперед. Промінь від курсора пробиває
    // кільце наскрізь: без `stopPropagation` клік дістав би й постер позаду.
    const onClick = (event: ThreeEvent<MouseEvent>) => {
        const delta = slotDelta(props.slot, props.position, props.count);

        event.stopPropagation();

        if (delta === 0) {
            props.onOpen();
        } else {
            props.onMove(delta);
        }
    };

    return (
        <group
            name={ `slot-${ props.slot }` }
            position={ [ x, 0, z ] }
            rotation-y={ angle }
            onClick={ onClick }
            onPointerOver={ event => {
                event.stopPropagation();
                setHovered(true);
            } }
            onPointerOut={ () => {
                setHovered(false);
            } }
        >
            <mesh
                name="frame"
                geometry={ props.frameGeometry }
                position-z={ FRAME_Z }
            >
                { /* Прозорість щокадру рахує кільце (`RingPosters`).
                    `depthWrite` вимкнено: невидима рамка інакше закривала б
                    те, що за нею. */ }
                <meshBasicMaterial
                    color={ LAMP }
                    opacity={ 0 }
                    depthWrite={ false }
                    transparent
                />
            </mesh>
            <Suspense fallback={ <DarkPlane geometry={ props.geometry } /> }>
                { url ? (
                    <PosterPlane
                        geometry={ props.geometry }
                        url={ url }
                    />
                ) : <DarkPlane geometry={ props.geometry } /> }
            </Suspense>
        </group>
    );
}

export type RingPostersProps = {
    items: HeroItem[],
    // Необмежена позиція каруселі: кут кільця — −36° на кожен крок.
    position: number,
    // Частка кроку від перетягування, від −0.5 до 0.5.
    offset: number,
    dragging: boolean,
    size: RingSize,
    // На скільки фільмів зсунутися: додатне — до наступних.
    onMove: (delta: number) => void,
    // Відкрити сторінку поточного фільму.
    onOpen: () => void,
    // Скільки секунд уже хитається плоске кільце: сцена продовжує з того самого
    // кута, інакше під час заміни на мить було б видно два кільця.
    swayStart?: () => number
};

// Кільце постерів без полотна — експорт для тестів (3d-home-poster-ring, D1).
export function RingPosters(props: RingPostersProps) {
    const { width, height, radius } = props.size;
    const { reducedMotion } = useScene();
    const slots = ringSlots(props.position, props.items.length);
    const geometry = useRoundedPlane(width, height, CORNER);
    const frameGeometry = useRoundedPlane(width + 2 * FRAME, height + 2 * FRAME, CORNER + FRAME);

    // Зовнішня група нахилена й похитується, внутрішня крутиться. Під reduced
    // motion нахилу немає, бо в плоскому кільці він — частина анімації.
    const sway = useRef<Group>(null);
    const ring = useRef<Group>(null);

    // Сцена не готова, доки немає перших десяти постерів. Далі кожен слот
    // вантажить свій сам, а сусідів поза вікном — наперед, щоб темної площини
    // ззаду не було видно.
    const [ start ] = useState(() => ({
        position: props.position,
        urls: slots.map(index => posterUrl(props.items[ index ])).filter(url => url !== null)
    }));

    useTexture(start.urls);

    useEffect(() => {
        if (props.position === start.position) {
            return;
        }

        const ahead = Math.floor(RING_SLOTS / 2) + 1;

        for (const position of [ props.position - ahead + 1, props.position + ahead ]) {
            const url = posterUrl(props.items[ mod(position, props.items.length) ]);

            if (url) {
                useTexture.preload(url);
            }
        }
    }, [ props.items, props.position, start ]);

    // Де кільце має бути, каже React, а де воно зараз — знає сама група. `damp`
    // іде від `delta`, тож швидкість не залежить від частоти кадрів. Поки
    // кільце тягнуть, воно рівно під пальцем, під reduced motion — одразу на
    // місці. Час похитування — сума `delta`, а не `clock` (`HelloPoster`).
    const target = -((2 * Math.PI) / slots.length) * (props.position + props.offset);
    const time = useRef<number | null>(null);
    // Куди світить прожектор. Стоїть у сцені поруч зі світлом: інакше three.js не
    // оновлював би його місця. Обидва поза кільцем — постери заїжджають у промінь.
    const [ spotTarget ] = useState(() => new Object3D());
    const invalidate = useThree(state => state.invalidate);

    // Під reduced motion кадри йдуть лише на прохання, а кут React не бачить.
    useEffect(() => {
        invalidate();
    }, [ invalidate, target ]);

    useFrame((_state, delta) => {
        if (!ring.current || !sway.current) {
            return;
        }

        if (reducedMotion) {
            ring.current.rotation.y = target;
            sway.current.rotation.y = 0;

            return;
        }

        ring.current.rotation.y = props.dragging ? target : MathUtils.damp(ring.current.rotation.y, target, TURN_SPEED, delta);
        // Перша `delta` — це весь час, поки вантажились текстури.
        time.current = time.current === null ? props.swayStart?.() ?? 0 : time.current + delta;
        sway.current.rotation.y = SWAY * Math.cos((2 * Math.PI * time.current) / SWAY_PERIOD);
    });

    // Рамка — з кута постера, а не зі стану «хто спереду»: так вона правильна й
    // посеред повороту. Стоїть нижче за рух: `useFrame` одного компонента йдуть
    // по черзі, і кут тут уже новий.
    useFrame(() => {
        ring.current?.children.forEach(slot => {
            const frame = slot.getObjectByName('frame') as Mesh<ShapeGeometry, MeshBasicMaterial>;

            frame.material.opacity = frameOpacity(ring.current!.rotation.y + slot.rotation.y, slots.length);
        });
    });

    return (
        <>
            <ambientLight intensity={ AMBIENT } />
            <primitive
                object={ spotTarget }
                position={ [ 0, 0, radius ] }
            />
            <spotLight
                target={ spotTarget }
                position={ [ 0.7 * radius, radius, 3 * radius ] }
                angle={ 0.3 }
                penumbra={ 0.5 }
                intensity={ SPOT }
                decay={ 0 }
                // Тіней немає: далі за передній постер промінь мусить згаснути.
                distance={ 4 * radius }
                color={ BEAM }
            />
            <group
                ref={ sway }
                name="sway"
                rotation-x={ reducedMotion ? 0 : TILT }
            >
                <group
                    ref={ ring }
                    name="ring"
                >
                    { slots.map((movieIndex, slot) => (
                        <RingPoster
                            key={ slot }
                            item={ props.items[ movieIndex ] }
                            slot={ slot }
                            count={ slots.length }
                            position={ props.position }
                            radius={ radius }
                            geometry={ geometry }
                            frameGeometry={ frameGeometry }
                            onMove={ props.onMove }
                            onOpen={ props.onOpen }
                        />
                    )) }
                </group>
            </group>
        </>
    );
}

// Камера навпроти центра кільця на відстані `perspective`. Кут огляду — з висоти
// полотна, тож розміри на екрані ті самі, що в CSS-кільці, за будь-якого полотна.
function RingCamera(props: { perspective: number }) {
    const height = useThree(state => state.size.height);

    return (
        <PerspectiveCamera
            position={ [ 0, 0, props.perspective ] }
            fov={ cameraFov(height, props.perspective) }
            makeDefault
        />
    );
}

type Props = Pick<RingPostersProps, 'items' | 'position' | 'onMove' | 'onOpen' | 'swayStart'> & {
    // Кільце взяли (`true`) і відпустили (`false`).
    onDragChange: (dragging: boolean) => void
};

// 3D-кільце популярних фільмів у hero (зміна 3d-home-poster-ring; spec home-page
// «Hero ring in 3D», «Hero ring gestures»). Плоска версія — `PosterRing`, з тими
// самими розмірами й місцями постерів (`ringGeometry.ts`).
//
// - Стан — зовні, у `useHeroCarousel`: сцена читає `position` і просить кроки.
// - Перетягування — події DOM на `<div>` полотна, а не мешів: fiber не передає
//   мешам `pointercancel`. `touch-pan-y` лишає браузеру вертикальну прокрутку.
// - `offsetSize`: від `md` блок кільця зменшено (`scale-95`), а fiber типово міряє
//   вже зменшене полотно й зменшив би його вдруге.
export default function PosterRingScene(props: Props) {
    const size = useMediaQuery(`(min-width: ${ breakpoints.md }px)`) ? RING_DESKTOP : RING_MOBILE;
    const drag = useRingDrag({
        stepWidth: () => ringStepWidth(size, Math.min(RING_SLOTS, props.items.length)),
        onMove: props.onMove,
        onDragChange: props.onDragChange
    });

    return (
        <SceneCanvas
            { ...drag.handlers }
            resize={ { offsetSize: true } }
            className={ cn('touch-pan-y touch-pinch-zoom select-none', { 'cursor-grabbing': drag.dragging }) }
        >
            <RingCamera perspective={ size.perspective } />
            <RingPosters
                items={ props.items }
                position={ props.position }
                offset={ drag.offset }
                dragging={ drag.dragging }
                size={ size }
                swayStart={ props.swayStart }
                onMove={ props.onMove }
                onOpen={ props.onOpen }
            />
        </SceneCanvas>
    );
}
