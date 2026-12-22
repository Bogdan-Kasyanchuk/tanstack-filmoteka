import { useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { MathUtils, type Mesh } from 'three';

import { tmdbTextureUrl } from '@/lib/tmdbImage';

import SceneCanvas from './SceneCanvas';
import { BEAM, PANEL } from './sceneColors';
import { useScene } from './sceneContext';

type Props = {
    posterPath: string
};

const WIDTH = 2;
const HEIGHT = 3;
const DEPTH = 0.1;

// Похитування — як `animate-tilt` у hero деталей: 7 s туди й назад.
const SWAY_FROM = -16;
const SWAY_TO = 12;
const SWAY_PERIOD = 7;

// Яку частку місця займає постер: решта — запас, щоб повернутий бокс не
// обрізало краєм полотна. Плоска версія на сторінці має той самий відступ.
const POSTER_SHARE = 0.8;

// Камера навпроти передньої грані. Відстань — перспектива 1000px для постера
// заввишки 525px, як у CSS-постера hero; кут огляду — щоб у висоту полотна
// вміщався постер разом із запасом.
const CAMERA_DISTANCE = 5.7;
const CAMERA_FOV = MathUtils.radToDeg(2 * Math.atan(HEIGHT / POSTER_SHARE / 2 / CAMERA_DISTANCE));

// Кут через `time` секунд: плавно від одного краю до іншого й назад.
function swayAngle(time: number) {
    const progress = (1 - Math.cos((2 * Math.PI * time) / SWAY_PERIOD)) / 2;

    return MathUtils.degToRad(MathUtils.lerp(SWAY_FROM, SWAY_TO, progress));
}

// Постер із товщиною у світлі лампи (r3f-foundation, D9). Ім'я `HelloPoster`
// експортоване для тесту: у ньому немає `<Canvas>`.
export function HelloPoster(props: Props) {
    const { reducedMotion } = useScene();
    const texture = useTexture(tmdbTextureUrl('poster', props.posterPath, 342));
    const mesh = useRef<Mesh>(null);
    // Скільки секунд сцена справді рухалась.
    //
    // - ref, а не стан: `useFrame` іде на кожен кадр, і `setState` 60 разів на
    //   секунду щоразу рендерив би компонент — а змінити треба одне число меша.
    // - Сума `delta`, а не `clock.elapsedTime`: той обнуляється щоразу, як
    //   сцена стає на паузу або знімається з неї, і постер стрибав би на початок.
    const time = useRef(0);

    useFrame((_state, delta) => {
        if (reducedMotion || !mesh.current) {
            return;
        }

        time.current += delta;
        mesh.current.rotation.y = swayAngle(time.current);
    });

    return (
        <>
            <ambientLight intensity={ 1.6 } />
            { /* «Projector light»: лампа праворуч згори, як у hero. */ }
            <spotLight
                position={ [ 3, 4, 5 ] }
                angle={ 0.5 }
                penumbra={ 1 }
                intensity={ 90 }
                color={ BEAM }
            />
            <mesh
                ref={ mesh }
                rotation-y={ swayAngle(0) }
            >
                <boxGeometry args={ [ WIDTH, HEIGHT, DEPTH ] } />
                { /* Грані бокса: +x, −x, +y, −y, +z, −z. Постер — на +z, до камери. */ }
                { [ 0, 1, 2, 3, 5 ].map(side => (
                    <meshStandardMaterial
                        key={ side }
                        attach={ `material-${ side }` }
                        color={ PANEL }
                    />
                )) }
                <meshStandardMaterial
                    attach="material-4"
                    map={ texture }
                />
            </mesh>
        </>
    );
}

// `watchFrameRate` вимкнено: кадри e2e малює процесор під навантаженням
// паралельних тестів. Саму перевірку частоти тестує `home-ring.spec.ts`.
export default function HelloPosterScene(props: Props) {
    return (
        <SceneCanvas
            camera={ { position: [ 0, 0, CAMERA_DISTANCE + DEPTH / 2 ], fov: CAMERA_FOV } }
            watchFrameRate={ false }
        >
            <HelloPoster posterPath={ props.posterPath } />
        </SceneCanvas>
    );
}
