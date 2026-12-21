// Кути нахилу постера hero (spec «Hero poster tilt»; poster-tilt, D2). Чисті
// функції: браузерні події читає `usePosterTilt`.

// Напрям нахилу від −1 до 1, однаковий для курсора й датчика: `x` — постер
// дивиться праворуч, `y` — донизу.
export type Tilt = { x: number, y: number };

// Нахил пристрою в осях екрана, у градусах: `x` росте, коли правий для
// користувача край іде донизу, `y` — коли дальній край піднімається.
export type Lean = { x: number, y: number };

// Крайні кути — ті самі, що в похитуванні на дошці Detail.
const MAX_TILT_Y = 16;
const MAX_TILT_X = 6;

// Нахил пристрою, за якого постер доходить до межі.
const MAX_LEAN = 20;

const RAD = Math.PI / 180;

function clamp(value: number) {
    return Math.min(1, Math.max(-1, value));
}

// Обидві осі ділимо на висоту постера, щоб чутливість не залежала від
// ширини hero.
export function tiltFromPointer(
    pointer: { x: number, y: number },
    rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>
): Tilt {
    return {
        x: clamp((pointer.x - rect.left - rect.width / 2) / rect.height),
        y: clamp((pointer.y - rect.top - rect.height / 2) / rect.height)
    };
}

// Рахується через вектор «вгору» в осях пристрою, а не прямо з кутів: біля
// вертикалі `gamma` стрибає з 90° на −90° (gimbal lock), а вектор — ні.
// `screenAngle` — `screen.orientation.angle`: повертає вектор в осі екрана.
export function leanFrom(orientation: { beta: number, gamma: number }, screenAngle: number): Lean {
    const beta = orientation.beta * RAD;
    const gamma = orientation.gamma * RAD;
    const angle = screenAngle * RAD;

    const upX = -Math.cos(beta) * Math.sin(gamma);
    const upY = Math.sin(beta);
    const upZ = Math.cos(beta) * Math.cos(gamma);

    const screenX = upX * Math.cos(angle) - upY * Math.sin(angle);
    const screenY = upX * Math.sin(angle) + upY * Math.cos(angle);

    return {
        // `clamp` — від похибки округлення: `asin(1.0000000002)` — NaN.
        x: Math.asin(clamp(-screenX)) / RAD,
        y: Math.atan2(screenY, upZ) / RAD
    };
}

// На скільки нахил змінився; `y` ходить по колу, тож береться коротший шлях.
export function leanDelta(lean: Lean, from: Lean): Lean {
    const y = lean.y - from.y;

    return {
        x: lean.x - from.x,
        y: ((y + 180) % 360 + 360) % 360 - 180
    };
}

export function tiltFromLean(lean: Lean, neutral: Lean): Tilt {
    const delta = leanDelta(lean, neutral);

    return {
        x: clamp(delta.x / MAX_LEAN),
        y: clamp(delta.y / MAX_LEAN)
    };
}

// Змінні для утиліти `poster-follow` (`app.css`). Додатний `rotateX`
// відхиляє верх назад, тобто дивиться вгору, тому знак `y` — навпаки.
export function tiltVars(tilt: Tilt) {
    return {
        '--tilt-x': `${ (-tilt.y * MAX_TILT_X).toFixed(2) }deg`,
        '--tilt-y': `${ (tilt.x * MAX_TILT_Y).toFixed(2) }deg`
    };
}
