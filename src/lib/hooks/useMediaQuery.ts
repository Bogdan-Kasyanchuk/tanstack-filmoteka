import { useSyncExternalStore } from 'react';

// Чи збігається медіазапит зараз. `useSyncExternalStore`, а не `useState` +
// `useEffect`: React сам підписується, читає знімок без «кадру зі старим
// значенням» і бере серверний знімок під час гідратації.
//
// Сервер вікна не бачить — там завжди `false`. Тож розмітку під ширину екрана
// роблять класами (`md:`), а хук — для того, чого CSS не вміє (розмір 3D-сцени).
export function useMediaQuery(query: string) {
    return useSyncExternalStore(
        onChange => {
            const media = window.matchMedia(query);

            media.addEventListener('change', onChange);

            return () => {
                media.removeEventListener('change', onChange);
            };
        },
        () => window.matchMedia(query).matches,
        () => false
    );
}
