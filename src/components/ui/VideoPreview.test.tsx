import { fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

import type { Video } from '@/tmdb/schemas/details';

import VideoPreview from './VideoPreview';

// spec ui-kit «Video previews and player» (прев'ю); page-movie-tv-details, D6.

const trailer: Video = {
    key: 'dfeUzm6KF4g',
    name: 'Fight Club | #TBT Trailer | 20th Century FOX',
    type: 'Trailer',
    publishedAt: '2019-10-15T18:59:47.000Z'
};

describe('VideoPreview', () => {
    test('a YouTube link in a new tab with the frame, the name and the meta', () => {
        render(<VideoPreview
            video={ trailer }
            sizes="302px"
        />);

        // Ім'я — дія й весь видимий підпис (spec accessibility «Accessible name
        // contains the visible label»).
        const link = screen.getByRole('link', {
            name: 'Play Fight Club | #TBT Trailer | 20th Century FOX Trailer · YouTube · October 15, 2019'
        });
        const image = link.querySelector('img')!;

        expect(link).toHaveAttribute('href', 'https://www.youtube.com/watch?v=dfeUzm6KF4g');
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        expect(image).toHaveAttribute('src', 'https://i.ytimg.com/vi/dfeUzm6KF4g/mqdefault.jpg');
        expect(image).toHaveAttribute('srcset', 'https://i.ytimg.com/vi/dfeUzm6KF4g/mqdefault.jpg 320w, https://i.ytimg.com/vi/dfeUzm6KF4g/hqdefault.jpg 480w');
        expect(image).toHaveAttribute('loading', 'lazy');
        expect(image).toHaveAttribute('alt', '');
        expect(link).toHaveTextContent('Trailer · YouTube · October 15, 2019');
        expect(screen.getByText(trailer.name)).toHaveClass('line-clamp-2');
    });

    test('no date — no empty part in the meta', () => {
        render(<VideoPreview
            video={ { ...trailer, publishedAt: null } }
            sizes="302px"
        />);

        expect(screen.getByText('Trailer · YouTube')).toBeInTheDocument();
    });

    test('after hydration a plain click opens the player instead of YouTube', () => {
        const onOpen = vi.fn();

        render(<VideoPreview
            video={ trailer }
            sizes="302px"
            onOpen={ onOpen }
        />);

        const link = screen.getByRole('link');

        expect(fireEvent.click(link)).toBe(false);
        expect(onOpen).toHaveBeenCalledTimes(1);
    });

    test('Ctrl-click is left to the browser', () => {
        const onOpen = vi.fn();

        render(<VideoPreview
            video={ trailer }
            sizes="302px"
            onOpen={ onOpen }
        />);

        expect(fireEvent.click(screen.getByRole('link'), { ctrlKey: true })).toBe(true);
        expect(onOpen).not.toHaveBeenCalled();
    });

    // Без JS прев'ю — посилання на YouTube, iframe немає.
    test('server HTML is a link without a player', () => {
        const html = renderToString(<VideoPreview
            video={ trailer }
            sizes="302px"
            onOpen={ vi.fn() }
        />);

        expect(html).toContain('href="https://www.youtube.com/watch?v=dfeUzm6KF4g"');
        expect(html).not.toContain('<iframe');
    });
});
