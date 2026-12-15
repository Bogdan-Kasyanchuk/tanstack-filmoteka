import { render } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { CARD_GRID_SIZES } from '@/lib/imageSizes';
import { tmdbSrc, tmdbSrcSet } from '@/lib/tmdbImage';

import TmdbImage from './TmdbImage';

// Requirement «TMDB images sized by kind» (specs/ui-kit; D6; баг 8.1, O11, O13).

function image(ui: React.ReactElement) {
    return render(ui).container.querySelector('img');
}

describe('TmdbImage', () => {
    test('a responsive image from the set of its kind', () => {
        const img = image(<TmdbImage
            kind="poster"
            path="/a.jpg"
            alt=""
            sizes={ CARD_GRID_SIZES }
        />);

        expect(img).toHaveAttribute('src', tmdbSrc('poster', '/a.jpg'));
        expect(img).toHaveAttribute('srcset', tmdbSrcSet('poster', '/a.jpg'));
        expect(img).toHaveAttribute('sizes', CARD_GRID_SIZES);
        expect(img).toHaveAttribute('decoding', 'async');
    });

    // Пропорції до завантаження: браузер резервує місце за width/height.
    test('reserves the 2:3 box of a poster', () => {
        const img = image(<TmdbImage
            kind="poster"
            path="/a.jpg"
            alt=""
            sizes="100vw"
        />);

        expect(Number(img?.getAttribute('width')) / Number(img?.getAttribute('height'))).toBeCloseTo(2 / 3);
    });

    test('lazy without priority', () => {
        const img = image(<TmdbImage
            kind="poster"
            path="/a.jpg"
            alt=""
            sizes="100vw"
        />);

        expect(img).toHaveAttribute('loading', 'lazy');
        expect(img).not.toHaveAttribute('fetchpriority');
    });

    test('a backdrop is low priority unless the page marks it', () => {
        const img = image(<TmdbImage
            kind="backdrop"
            path="/b.jpg"
            alt=""
            sizes="100vw"
        />);

        expect(img).toHaveAttribute('loading', 'lazy');
        expect(img).toHaveAttribute('fetchpriority', 'low');
    });

    // Декоративні постери кільця hero (page-home, D3): у черзі після вмісту.
    test('a poster marked low priority is lazy and low', () => {
        const img = image(<TmdbImage
            kind="poster"
            path="/a.jpg"
            alt=""
            sizes="100vw"
            lowPriority
        />);

        expect(img).toHaveAttribute('loading', 'lazy');
        expect(img).toHaveAttribute('fetchpriority', 'low');
    });

    test.each([ 'poster', 'backdrop' ] as const)('priority %s: eager and high', kind => {
        const img = image(<TmdbImage
            kind={ kind }
            path="/a.jpg"
            alt=""
            sizes="100vw"
            priority
        />);

        expect(img).toHaveAttribute('loading', 'eager');
        expect(img).toHaveAttribute('fetchpriority', 'high');
    });

    test('nothing without a path — the card draws its own placeholder', () => {
        const { container } = render(<TmdbImage
            kind="poster"
            path={ null }
            alt=""
            sizes="100vw"
        />);

        expect(container).toBeEmptyDOMElement();
    });
});
