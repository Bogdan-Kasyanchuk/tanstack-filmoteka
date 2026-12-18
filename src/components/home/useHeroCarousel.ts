import { useEffect, useState } from 'react';

import { mod } from '@/lib/mod';

const AUTOPLAY_MS = 5000;

type Change = 'initial' | 'user' | 'auto';

export function useHeroCarousel(options: { total: number, canAutoplay: boolean }) {
    const [ state, setState ] = useState({ position: 0, lastChange: 'initial' as Change });
    const [ paused, setPaused ] = useState(false);

    const step = (delta: number, change: Change) => {
        setState(prev => ({ position: prev.position + delta, lastChange: change }));
    };

    const move = (delta: number) => {
        step(delta, 'user');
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
        // На скільки місць зсунутися: додатне — до наступних. Галерея людини
        // ставить так кільце одразу на обране фото (gallery-viewer-and-crew, D1).
        move,
        next: () => {
            move(1);
        },
        previous: () => {
            move(-1);
        },
        togglePause: () => {
            setPaused(prev => !prev);
        }
    };
}