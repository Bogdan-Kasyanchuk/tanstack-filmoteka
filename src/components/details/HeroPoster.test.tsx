import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { HERO_POSTER_SIZES } from '@/lib/imageSizes';
import { tmdbSrcSet } from '@/lib/tmdbImage';

import { stubIntersectionObserver } from '../../../tests/unit/intersectionObserver';
import { stubMatchMedia } from '../../../tests/unit/matchMedia';

import HeroPoster from './HeroPoster';

// Постер hero деталей і сезону, а з `kind="profile"` — фото людини
// (page-person, D2).

beforeEach(() => {
    stubMatchMedia();
    stubIntersectionObserver();
});

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('HeroPoster', () => {
    test('a poster by default', () => {
        const { container } = render(<HeroPoster
            posterPath="/a.jpg"
            title="Fight Club"
        />);
        const img = container.querySelector('img');

        expect(img).toHaveAttribute('srcset', tmdbSrcSet('poster', '/a.jpg'));
        expect(img).toHaveAttribute('sizes', HERO_POSTER_SIZES);
        expect(img).toHaveAttribute('fetchpriority', 'high');
        expect(img).toHaveAttribute('alt', '');
    });

    test('a person photo comes from the profile widths, up to h632', () => {
        const { container } = render(<HeroPoster
            kind="profile"
            posterPath="/p.jpg"
            title="Michael Fassbender"
        />);
        const srcSet = container.querySelector('img')?.getAttribute('srcset');

        expect(srcSet).toBe(tmdbSrcSet('profile', '/p.jpg'));
        expect(srcSet).toContain('/h632/p.jpg');
    });

    test('without a picture — the icon, or the given fallback', () => {
        const { container, rerender } = render(<HeroPoster
            posterPath={ null }
            title="Michael Fassbender"
        />);

        expect(container.querySelector('img')).toBeNull();
        expect(container.querySelector('svg')).not.toBeNull();

        rerender(<HeroPoster
            posterPath={ null }
            title="Michael Fassbender"
            fallback={ <span data-testid="fallback">MF</span> }
        />);

        expect(container.querySelector('img')).toBeNull();
        expect(container.querySelector('svg')).toBeNull();
        expect(container.querySelector('[data-testid="fallback"]')).toHaveTextContent('MF');
    });
});
