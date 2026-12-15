import { vi } from 'vitest';

// jsdom не має `matchMedia`. Стаб відповідає `matches` за переданою мапою
// «запит → збіг» і дає тесту змінити збіг з подією `change`, як браузер,
// коли користувач перемкнув системне налаштування.
//
//   const media = stubMatchMedia({ '(prefers-reduced-motion: reduce)': true });
//   media.set('(prefers-reduced-motion: reduce)', false);
export function stubMatchMedia(initial: Record<string, boolean> = {}) {
    const state = new Map(Object.entries(initial));
    const listeners = new Map<string, Set<() => void>>();

    const listenersOf = (query: string) => {
        let set = listeners.get(query);

        if (!set) {
            set = new Set();
            listeners.set(query, set);
        }

        return set;
    };

    vi.stubGlobal('matchMedia', (query: string) => ({
        media: query,
        get matches() {
            return state.get(query) ?? false;
        },
        addEventListener: (_type: 'change', listener: () => void) => {
            listenersOf(query).add(listener);
        },
        removeEventListener: (_type: 'change', listener: () => void) => {
            listenersOf(query).delete(listener);
        }
    }));

    return {
        set(query: string, matches: boolean) {
            state.set(query, matches);
            listenersOf(query).forEach(listener => {
                listener();
            });
        },
        listenerCount(query: string) {
            return listenersOf(query).size;
        }
    };
}
