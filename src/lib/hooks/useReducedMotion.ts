import { useSyncExternalStore } from 'react';

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void) {
    const media = window.matchMedia(REDUCED_MOTION_QUERY);

    media.addEventListener('change', onChange);

    return () => {
        media.removeEventListener('change', onChange);
    };
}

function getSnapshot() {
    return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

// Сервер налаштування не знає — рух дозволено. Те, що під `reduce` має
// зникнути з першого кадру, ховає ще й CSS (`motion-reduce:hidden`).
function getServerSnapshot() {
    return false;
}

// Користувач просить менше руху (page-home, D4). `useSyncExternalStore`, а не
// `useState` + `useEffect`: React сам підписується, читає знімок без «кадру
// зі старим значенням» і бере серверний знімок під час гідратації.
// Зміна 12 (r3f-foundation) перевикористає цей хук для сцен.
export function useReducedMotion() {
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
