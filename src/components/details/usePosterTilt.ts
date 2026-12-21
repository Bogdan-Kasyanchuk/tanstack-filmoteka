import { type RefObject, useEffect } from 'react';

import { hasOrientationSensor, requestOrientationAccess } from '@/lib/deviceOrientation';
import { useInView } from '@/lib/hooks/useInView';
import { useReducedMotion } from '@/lib/hooks/useReducedMotion';

import { type Lean, type Tilt, leanDelta, leanFrom, tiltFromLean, tiltFromPointer, tiltVars } from './posterTilt';

// Пристрій без миші: на ноутбуці з датчиком працює курсор.
export const TOUCH_QUERY = '(hover: none) and (pointer: coarse)';

// Менший рух — тремтіння руки, у градусах.
const MOVE_THRESHOLD = 2;
// Скільки пристрій має бути нерухомим, щоб постер знову похитувався.
const REST_DELAY = 3000;

const SWAY_VAR = '--sway';

function transformOf(element: Element) {
    return new DOMMatrix(getComputedStyle(element).transform);
}

// Вмикає чи вимикає похитування без стрибка (прийом FLIP; D1). `change` міняє
// змінні миттєво, а шар нахилу дістає трансформацію, з якою постер стоїть
// рівно там, де стояв, — і вже звідти CSS-перехід веде його до цілі.
function switchSmoothly(element: HTMLElement, change: () => void) {
    const layer = element.querySelector<HTMLElement>('.poster-follow');
    const swayLayer = layer?.parentElement;

    if (!layer || !swayLayer) {
        change();

        return;
    }

    const pose = transformOf(swayLayer).multiply(transformOf(layer));

    change();
    layer.style.transition = 'none';
    layer.style.transform = transformOf(swayLayer).inverse().multiply(pose).toString();
    // Читання змушує браузер прийняти цю позу за початок переходу.
    void getComputedStyle(layer).transform;
    layer.style.removeProperty('transition');
    layer.style.removeProperty('transform');
}

function isTilted(element: HTMLElement) {
    return element.style.getPropertyValue(SWAY_VAR) !== '';
}

function follow(element: HTMLElement, tilt: Tilt) {
    const change = () => {
        for (const [ name, value ] of Object.entries(tiltVars(tilt))) {
            element.style.setProperty(name, value);
        }

        element.style.setProperty(SWAY_VAR, '0');
    };

    // Уже нахилений постер лише міняє ціль — перехід перенацілює браузер.
    if (isTilted(element)) {
        change();
    } else {
        switchSmoothly(element, change);
    }
}

function release(element: HTMLElement) {
    if (!isTilted(element)) {
        return;
    }

    switchSmoothly(element, () => {
        for (const name of [ '--tilt-x', '--tilt-y', SWAY_VAR ]) {
            element.style.removeProperty(name);
        }
    });
}

// Старий Safari (до 16.4) не має `screen.orientation`: лишається портретна.
function screenAngle() {
    return (window.screen as { orientation?: ScreenOrientation }).orientation?.angle ?? 0;
}

// Слухає датчик; повертає відписку. Перше значення — нейтраль, від неї
// рахується нахил. Пристрій завмер або екран повернувся — нейтраль нова.
function followDevice(element: HTMLElement) {
    let neutral: Lean | null = null;
    // Положення, від якого рахується «пристрій зрушив».
    let anchor: Lean | null = null;
    let angle = screenAngle();
    // Є таймер — постер нахилено.
    let restTimer: number | undefined;

    const rest = () => {
        window.clearTimeout(restTimer);
        restTimer = undefined;
        neutral = null;
        anchor = null;
        release(element);
    };

    const handleOrientation = (event: DeviceOrientationEvent) => {
        if (event.beta === null || event.gamma === null) {
            return;
        }

        const nextAngle = screenAngle();

        if (nextAngle !== angle) {
            angle = nextAngle;
            rest();
        }

        const lean = leanFrom({ beta: event.beta, gamma: event.gamma }, angle);

        if (!neutral || !anchor) {
            neutral = lean;
            anchor = lean;

            return;
        }

        const moved = leanDelta(lean, anchor);

        if (Math.hypot(moved.x, moved.y) >= MOVE_THRESHOLD) {
            anchor = lean;
            window.clearTimeout(restTimer);
            restTimer = window.setTimeout(rest, REST_DELAY);
        }

        if (restTimer !== undefined) {
            follow(element, tiltFromLean(lean, neutral));
        }
    };

    window.addEventListener('deviceorientation', handleOrientation);

    return () => {
        window.removeEventListener('deviceorientation', handleOrientation);
        rest();
    };
}

// Нахил постера hero за курсором і за датчиком пристрою (spec «Hero poster
// tilt»; poster-tilt, D3–D4). `ref` — обгортка `perspective-hero`: сама вона не
// трансформується, тож її прямокутник сталий.
//
// Пише CSS-змінні прямо в `style`, без стану React: подій десятки на секунду,
// а рендерити нема чого. Плавність дає перехід `poster-follow`, тож немає й
// циклу `requestAnimationFrame`. Під reduced motion не підписується ні на що.
export function usePosterTilt(ref: RefObject<HTMLElement | null>) {
    const reducedMotion = useReducedMotion();
    const inView = useInView(ref);

    // Курсор діє в усьому hero — найближчому предку з `data-tilt-area`.
    useEffect(() => {
        const element = ref.current;

        if (!element || reducedMotion) {
            return;
        }

        const area = element.closest<HTMLElement>('[data-tilt-area]') ?? element;

        const handleMove = (event: PointerEvent) => {
            if (event.pointerType !== 'touch') {
                follow(element, tiltFromPointer({ x: event.clientX, y: event.clientY }, element.getBoundingClientRect()));
            }
        };

        const handleLeave = (event: PointerEvent) => {
            if (event.pointerType !== 'touch') {
                release(element);
            }
        };

        area.addEventListener('pointermove', handleMove);
        area.addEventListener('pointerleave', handleLeave);

        return () => {
            area.removeEventListener('pointermove', handleMove);
            area.removeEventListener('pointerleave', handleLeave);
            release(element);
        };
    }, [ ref, reducedMotion ]);

    // Датчик: лише без миші й поки постер на екрані. На iOS спершу тиха
    // спроба; рішення ще немає — запит відкриє дотик до постера, один раз.
    useEffect(() => {
        const element = ref.current;

        if (!element || reducedMotion || !inView || !hasOrientationSensor() || !window.matchMedia(TOUCH_QUERY).matches) {
            return;
        }

        let active = true;
        let stop: (() => void) | undefined;

        const start = () => {
            if (active) {
                stop = followDevice(element);
            }
        };

        const handleClick = () => {
            element.removeEventListener('click', handleClick);
            void requestOrientationAccess().then(access => {
                if (access === 'granted') {
                    start();
                }
            });
        };

        void requestOrientationAccess().then(access => {
            if (access === 'granted') {
                start();
            } else if (access === 'needs-tap' && active) {
                element.addEventListener('click', handleClick);
            }
        });

        return () => {
            active = false;
            element.removeEventListener('click', handleClick);
            stop?.();
        };
    }, [ ref, reducedMotion, inView ]);
}
