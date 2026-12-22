import { describe, expect, test } from 'vitest';

import { frameloopFor } from './frameloopFor';

// spec scene-3d «Paused when not seen», «Reduced motion» (r3f-foundation, D4).
describe('frameloopFor', () => {
    test.each([
        { visible: true, reducedMotion: false },
        { visible: false, reducedMotion: false },
        { visible: true, reducedMotion: true },
        { visible: false, reducedMotion: true }
    ])('before the first frame: on demand, even off screen (%o)', state => {
        expect(frameloopFor({ ready: false, ...state })).toBe('demand');
    });

    test.each([ false, true ])('not seen: no frames (reduced motion %s)', reducedMotion => {
        expect(frameloopFor({ ready: true, visible: false, reducedMotion })).toBe('never');
    });

    test('reduced motion: only on demand', () => {
        expect(frameloopFor({ ready: true, visible: true, reducedMotion: true })).toBe('demand');
    });

    test('a still scene: only on demand, and nothing when not seen', () => {
        expect(frameloopFor({ ready: true, visible: true, reducedMotion: false, still: true })).toBe('demand');
        expect(frameloopFor({ ready: true, visible: false, reducedMotion: false, still: true })).toBe('never');
    });

    test('seen: every frame', () => {
        expect(frameloopFor({ ready: true, visible: true, reducedMotion: false })).toBe('always');
    });
});
