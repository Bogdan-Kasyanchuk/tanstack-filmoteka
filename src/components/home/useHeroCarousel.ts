import { useEffect, useState } from 'react';

const AUTOPLAY_MS = 5000;

type Change = 'initial' | 'user' | 'auto';

function mod(n: number, m: number) {
    return ((n % m) + m) % m;
}

export function useHeroCarousel(options: { total: number, canAutoplay: boolean }) {
    const [ state, setState ] = useState({ position: 0, lastChange: 'initial' as Change });
    const [ paused, setPaused ] = useState(false);

    const step = (delta: number, change: Change) => {
        setState(prev => ({ position: prev.position + delta, lastChange: change }));
    };

    const autoplay = options.canAutoplay && !paused && options.total > 1;

    useEffect(() => {
        if (!autoplay) {
            return;
        }

        const timer = setTimeout(() => {
            step(1, 'auto');
        }, AUTOPLAY_MS);

        return () => {
            clearTimeout(timer);
        };
    }, [ autoplay, state.position ]);

    return {
        position: state.position,
        index: options.total > 0 ? mod(state.position, options.total) : 0,
        lastChange: state.lastChange,
        paused,
        next: () => {
            step(1, 'user');
        },
        previous: () => {
            step(-1, 'user');
        },
        togglePause: () => {
            setPaused(prev => !prev);
        }
    };
}