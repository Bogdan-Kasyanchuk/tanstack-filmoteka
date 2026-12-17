import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import YouTubePlayer from './YouTubePlayer';

// spec ui-kit «Video previews and player»; page-season-episode-modal, D8.
describe('YouTubePlayer', () => {
    test('a no-cookie YouTube iframe that starts at once, named by the video', () => {
        render(
            <YouTubePlayer
                videoKey="qtRKdVHc-cE"
                title="Fight Club | #TBT Trailer"
            />
        );

        const player = screen.getByTitle('Fight Club | #TBT Trailer');

        expect(player.tagName).toBe('IFRAME');
        expect(player).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/qtRKdVHc-cE?autoplay=1&rel=0');
        expect(player.getAttribute('allow')).toContain('autoplay');
        expect(player.getAttribute('allow')).toContain('fullscreen');
    });

    test('autoFocus moves focus to the player; without it focus stays put', () => {
        const { unmount } = render(
            <YouTubePlayer
                videoKey="qtRKdVHc-cE"
                title="Trailer"
                autoFocus
            />
        );

        expect(screen.getByTitle('Trailer')).toHaveFocus();

        unmount();
        render(
            <YouTubePlayer
                videoKey="qtRKdVHc-cE"
                title="Trailer"
            />
        );

        expect(screen.getByTitle('Trailer')).not.toHaveFocus();
    });
});
