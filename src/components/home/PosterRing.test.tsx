import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, test, vi } from 'vitest';

import { loadHomeHero } from '@/tmdb/lists.server';
import type { HeroItem } from '@/tmdb/schemas/hero';

import PosterRing from './PosterRing';

// Фільми hero — з фікстури через той самий `loadHomeHero`, що й на сервері (MSW).
vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

let items: HeroItem[];

beforeAll(async () => {
    items = await loadHomeHero({ locale: 'en' });
});

function frontPoster(container: HTMLElement) {
    return container.querySelector('[data-front="true"] img');
}

describe('PosterRing', () => {
    // spec home-page «Ring is hidden from assistive technologies».
    test('is hidden from assistive technologies and does not catch clicks', () => {
        const { container } = render(<PosterRing
            items={ items }
            position={ 0 }
        />);

        const ring = container.firstElementChild;

        expect(ring).toHaveAttribute('aria-hidden', 'true');
        expect(ring).toHaveClass('pointer-events-none');
        expect(screen.queryAllByRole('img')).toHaveLength(0);
    });

    test('ten posters, the current movie in front', () => {
        const { container } = render(<PosterRing
            items={ items }
            position={ 3 }
        />);

        expect(container.querySelectorAll('img')).toHaveLength(10);
        expect(container.querySelectorAll('[data-front="true"]')).toHaveLength(1);
        expect(frontPoster(container)?.getAttribute('src')).toContain(items[ 3 ]!.posterPath!);
    });

    test('a position before the first movie puts the last one in front', () => {
        const { container } = render(<PosterRing
            items={ items }
            position={ -1 }
        />);

        expect(frontPoster(container)?.getAttribute('src')).toContain(items.at(-1)!.posterPath!);
    });

    // Кільце повертається на −36° за крок; позиція не загортається (D1).
    test('the ring turns by 36° per step', () => {
        const { container } = render(<PosterRing
            items={ items }
            position={ 21 }
        />);

        expect(container.querySelector('[data-ring]')).toHaveStyle({ transform: 'rotateY(-756deg)' });
    });

    // Лише фільм №1, що спереду при SSR, — LCP-кандидат (D3).
    test('only the first front poster is a priority image, the rest are lazy and low', () => {
        const { container } = render(<PosterRing
            items={ items }
            position={ 0 }
        />);

        const front = frontPoster(container);
        const rest = [ ...container.querySelectorAll('[data-front="false"] img') ];

        expect(front).toHaveAttribute('fetchpriority', 'high');
        expect(rest).toHaveLength(9);
        rest.forEach(img => {
            expect(img).toHaveAttribute('loading', 'lazy');
            expect(img).toHaveAttribute('fetchpriority', 'low');
        });
    });
});
