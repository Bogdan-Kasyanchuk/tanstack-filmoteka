import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import type { Video } from '@/tmdb/schemas/details';

import { stubDialog, unstubDialog } from '../../../tests/unit/dialog';

import VideoDialog from './VideoDialog';

// spec ui-kit «Video previews and player»; page-movie-tv-details, D6.

const SECOND: Video = { key: 'BdJKm16Co6M', name: 'Fight Club - Theatrical Trailer', type: 'Trailer', publishedAt: '2014-06-10T22:00:00.000Z' };

const VIDEOS: Video[] = [
    { key: 'qtRKdVHc-cE', name: 'Fight Club | #TBT Trailer', type: 'Trailer', publishedAt: '2019-10-15T15:00:00.000Z' },
    SECOND,
    { key: 'dfeUzm6KF4g', name: 'Behind the scenes', type: 'Featurette', publishedAt: null }
];

function Page(props: { initial: number | null }) {
    const [ openIndex, setOpenIndex ] = useState(props.initial);

    return (
        <VideoDialog
            videos={ VIDEOS }
            openIndex={ openIndex }
            onIndexChange={ setOpenIndex }
            onClose={ () => {
                setOpenIndex(null);
            } }
        />
    );
}

beforeEach(() => {
    stubDialog();
});

afterEach(() => {
    unstubDialog();
});

describe('VideoDialog', () => {
    test('closed — no dialog content and no iframe', () => {
        const { container } = render(<Page initial={ null } />);

        expect(screen.queryByRole('dialog')).toBeNull();
        expect(container.querySelector('iframe')).toBeNull();
    });

    test('opens at index 1 — "2 / 3", the video\'s player, badges and YouTube link', () => {
        render(<Page initial={ 1 } />);

        const dialog = screen.getByRole('dialog', { name: SECOND.name });

        expect(dialog).toHaveTextContent('2 / 3');
        expect(screen.getByTitle(SECOND.name)).toHaveAttribute(
            'src',
            'https://www.youtube-nocookie.com/embed/BdJKm16Co6M?autoplay=1&rel=0'
        );
        expect(screen.getByText('Trailer')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Watch on YouTube' })).toHaveAttribute(
            'href',
            'https://www.youtube.com/watch?v=BdJKm16Co6M'
        );
        expect(screen.getByRole('button', { name: 'Previous video' })).toBeEnabled();
    });

    test('Next steps to "3 / 3", where Next is disabled; no date badge without a date', () => {
        render(<Page initial={ 1 } />);

        fireEvent.click(screen.getByRole('button', { name: 'Next video' }));

        const dialog = screen.getByRole('dialog', { name: 'Behind the scenes' });

        expect(dialog).toHaveTextContent('3 / 3');
        expect(screen.getByRole('button', { name: 'Next video' })).toBeDisabled();
        expect(screen.getByTitle('Behind the scenes')).toHaveAttribute('src', expect.stringContaining('/embed/dfeUzm6KF4g'));
        expect(dialog.querySelectorAll('[data-tone="neutral"]')).toHaveLength(0);
    });

    test('Previous is disabled on the first video', () => {
        render(<Page initial={ 0 } />);

        expect(screen.getByRole('button', { name: 'Previous video' })).toBeDisabled();
    });

    test('close removes the iframe', () => {
        const { container } = render(<Page initial={ 1 } />);

        fireEvent.click(screen.getByRole('button', { name: 'Close' }));

        expect(container.querySelector('iframe')).toBeNull();
        expect(screen.queryByRole('dialog')).toBeNull();
    });
});
