import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, test, vi } from 'vitest';

import { loadPerson } from '@/tmdb/person.server';

import { type Credit, filmographyGroups } from './filmographyGroups';
import StarTooltip from './StarTooltip';

// spec person-page «Career map gestures»; 3d-person-constellation, D7.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

const PANEL_WIDTH = 350;

let slave: Credit;

beforeAll(async () => {
    const [ acting ] = filmographyGroups(await loadPerson({ id: 17288, locale: 'en' }));

    slave = acting!.credits.find(({ card }) => card.title === '12 Years a Slave')!;
});

function renderTooltip(props: Partial<Parameters<typeof StarTooltip>[ 0 ]> = {}) {
    render(
        <StarTooltip
            credit={ slave }
            at={ { x: 0.3, y: 0.4 } }
            panelWidth={ PANEL_WIDTH }
            { ...props }
        />
    );

    return screen.getByRole('tooltip');
}

describe('StarTooltip', () => {
    test('title, year, role, type and score', () => {
        expect(renderTooltip()).toHaveTextContent(/^12 Years a Slave\s*2013 · as Edwin Epps\s*Movie\s*7\.9$/);
    });

    test('unknown role: only the year', () => {
        expect(renderTooltip({ credit: { ...slave, roles: null } })).toHaveTextContent(/^12 Years a Slave\s*2013\s*Movie\s*7\.9$/);
    });

    test('a TV show', () => {
        expect(renderTooltip({ credit: { ...slave, card: { ...slave.card, media: 'tv' } } })).toHaveTextContent('TV');
    });

    test('on the side with more room and never wider than it', () => {
        const right = renderTooltip();

        expect(right.style.transform).toBe('translate(28px, -40%)');
        expect(Number.parseFloat(right.style.maxWidth)).toBeLessThanOrEqual(0.7 * PANEL_WIDTH - 28);
    });

    test('a star on the right: the tooltip is to the left', () => {
        const left = renderTooltip({ at: { x: 0.9, y: 0.4 } });

        expect(left.style.transform).toBe('translate(calc(-100% - 28px), -40%)');
        expect(left.style.maxWidth).toBe('240px');
    });

    test('the mouse goes through it, a finger opens the title', () => {
        expect(renderTooltip()).toHaveClass('pointer-events-none');
    });

    test('a tap opens the title and does not reach the map', () => {
        const onOpen = vi.fn();
        const onMap = vi.fn();

        render(
            <div
                onClick={ onMap }
                onPointerDown={ onMap }
            >
                <StarTooltip
                    credit={ slave }
                    at={ { x: 0.3, y: 0.4 } }
                    panelWidth={ PANEL_WIDTH }
                    onOpen={ onOpen }
                />
            </div>
        );

        const tooltip = screen.getByRole('tooltip');

        expect(tooltip).not.toHaveClass('pointer-events-none');

        fireEvent.pointerDown(tooltip);
        fireEvent.click(tooltip);

        expect(onOpen).toHaveBeenCalledOnce();
        expect(onMap).not.toHaveBeenCalled();
    });
});
