import { useMediaQuery } from './useMediaQuery';

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

// Користувач просить менше руху (page-home, D4). Сервер налаштування не знає —
// рух дозволено. Те, що під `reduce` має зникнути з першого кадру, ховає ще й
// CSS (`motion-reduce:hidden`).
export function useReducedMotion() {
    return useMediaQuery(REDUCED_MOTION_QUERY);
}
