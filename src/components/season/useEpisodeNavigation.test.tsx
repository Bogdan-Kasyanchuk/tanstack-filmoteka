import { Link } from '@tanstack/react-router';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { renderAtUrl } from '../../../tests/unit/router';

import { useEpisodeNavigation } from './useEpisodeNavigation';

// Червоні тести 👤-задачі 5.2 (page-season-episode-modal, D2; spec «Episode
// modal address», «Episode modal navigation»): адреса каже, чи модалка
// відкрита, а запис історії — звідки її відкрили.
//
// | Дія                     | Навігація                                           |
// |-------------------------|-----------------------------------------------------|
// | картка епізоду          | push, `state.episodeFromSeason`                     |
// | «Previous» / «Next»     | replace, позначка переноситься                       |
// | закриття з позначкою    | `history.back()` — попередній запис і є сторінка    |
// | закриття без позначки   | replace на адресу без `episode`                      |
//
// Історія — у пам'яті (`renderAtUrl` з `before`): сторінка серіалу, потім сезон.
// Що бачить користувач у браузері (прокрутка, Back, фокус) — e2e у
// tests/e2e/season.spec.ts.

const SHOW = '/tv-shows/1396';
const SEASON = '/tv-shows/1396/season/1';

function Harness() {
    const navigation = useEpisodeNavigation();

    return (
        <>
            <output data-testid="episode">{ String(navigation.episode) }</output>
            <Link { ...navigation.openOptions(1) }>Open 1</Link>
            <Link { ...navigation.stepOptions(2) }>Step 2</Link>
            <Link { ...navigation.stepOptions(3) }>Step 3</Link>
            <button
                type="button"
                onClick={ () => {
                    navigation.close();
                } }
            >
                Close
            </button>
        </>
    );
}

function render(url: string) {
    return renderAtUrl(<Harness />, url, { before: [ SHOW ] });
}

function click(name: string) {
    fireEvent.click(screen.getByRole(name === 'Close' ? 'button' : 'link', { name }));
}

async function expectAt(router: Awaited<ReturnType<typeof render>>[ 'router' ], href: string) {
    await waitFor(() => {
        expect(router.history.location.href).toBe(href);
    });
}

describe('episode', () => {
    test('comes from the address', async () => {
        await render(`${ SEASON }?episode=2`);

        expect(screen.getByTestId('episode')).toHaveTextContent('2');
    });

    test('no episode in the address — undefined', async () => {
        await render(SEASON);

        expect(screen.getByTestId('episode')).toHaveTextContent('undefined');
    });
});

describe('openOptions', () => {
    test('a link to the same page with ?episode', async () => {
        await render(SEASON);

        expect(screen.getByRole('link', { name: 'Open 1' })).toHaveAttribute('href', `${ SEASON }?episode=1`);
    });

    test('the link keeps the language prefix', async () => {
        await render(`/uk${ SEASON }`);

        expect(screen.getByRole('link', { name: 'Open 1' })).toHaveAttribute('href', `/uk${ SEASON }?episode=1`);
    });

    // Back закриває модалку: відкриття додає запис і позначає його.
    test('pushes an entry marked episodeFromSeason', async () => {
        const { router } = await render(SEASON);

        expect(router.history.length).toBe(2);

        click('Open 1');
        await expectAt(router, `${ SEASON }?episode=1`);

        expect(router.history.length).toBe(3);
        expect(router.history.location.state.episodeFromSeason).toBe(true);
        expect(screen.getByTestId('episode')).toHaveTextContent('1');
    });
});

describe('stepOptions', () => {
    // Back після кроків закриває модалку, а не гортає епізоди назад.
    test('replace the entry and carry the mark over', async () => {
        const { router } = await render(SEASON);

        click('Open 1');
        await expectAt(router, `${ SEASON }?episode=1`);
        click('Step 2');
        await expectAt(router, `${ SEASON }?episode=2`);
        click('Step 3');
        await expectAt(router, `${ SEASON }?episode=3`);

        expect(router.history.length).toBe(3);
        expect(router.history.location.state.episodeFromSeason).toBe(true);
    });

    test('a step from a direct address stays unmarked', async () => {
        const { router } = await render(`${ SEASON }?episode=2`);

        click('Step 3');
        await expectAt(router, `${ SEASON }?episode=3`);

        expect(router.history.length).toBe(2);
        expect(router.history.location.state.episodeFromSeason).toBeFalsy();
    });
});

describe('close', () => {
    // Попередній запис — та сама сторінка без модалки; Back після закриття
    // веде геть із сезону, а не відкриває модалку знову.
    test('after opening from the page — goes back; Back then leaves the season', async () => {
        const { router } = await render(SEASON);

        click('Open 1');
        await expectAt(router, `${ SEASON }?episode=1`);
        click('Close');
        await expectAt(router, SEASON);

        expect(screen.getByTestId('episode')).toHaveTextContent('undefined');

        router.history.back();
        await expectAt(router, SHOW);
    });

    test('after opening and two steps — still one Back to the page', async () => {
        const { router } = await render(SEASON);

        click('Open 1');
        await expectAt(router, `${ SEASON }?episode=1`);
        click('Step 2');
        await expectAt(router, `${ SEASON }?episode=2`);
        click('Step 3');
        await expectAt(router, `${ SEASON }?episode=3`);
        click('Close');
        await expectAt(router, SEASON);

        router.history.back();
        await expectAt(router, SHOW);
    });

    // Пряма адреса (чи оновлення без позначки): повертатися нікуди — заміна.
    test('on a direct address — replaces it with the address without episode', async () => {
        const { router } = await render(`${ SEASON }?episode=2`);

        click('Close');
        await expectAt(router, SEASON);

        expect(router.history.length).toBe(2);

        router.history.back();
        await expectAt(router, SHOW);
    });

    test('keeps other search params', async () => {
        const { router } = await render(`${ SEASON }?episode=2&utm=x`);

        click('Close');
        await expectAt(router, `${ SEASON }?utm=x`);
    });
});

// Зміна search не мусить гортати сторінку під модалкою нагору.
describe('scroll', () => {
    test('open and step options do not reset scroll; a step replaces', async () => {
        // Функції (`search`, `state`) JSON відкидає — лишаються прапорці навігації.
        function Probe() {
            const navigation = useEpisodeNavigation();

            return (
                <>
                    <output data-testid="open">{ JSON.stringify(navigation.openOptions(1)) }</output>
                    <output data-testid="step">{ JSON.stringify(navigation.stepOptions(2)) }</output>
                </>
            );
        }

        await renderAtUrl(<Probe />, SEASON);

        const open = JSON.parse(screen.getByTestId('open').textContent ?? '{}') as Record<string, unknown>;
        const step = JSON.parse(screen.getByTestId('step').textContent ?? '{}') as Record<string, unknown>;

        expect(open).toMatchObject({ resetScroll: false });
        expect(open.replace).toBeFalsy();
        expect(step).toMatchObject({ resetScroll: false, replace: true });
    });

    test('closing a direct address does not reset scroll', async () => {
        const { router } = await render(`${ SEASON }?episode=2`);
        const navigate = vi.spyOn(router, 'navigate');

        click('Close');
        await expectAt(router, SEASON);

        expect(navigate).toHaveBeenCalledTimes(1);
        expect(navigate).toHaveBeenCalledWith(expect.objectContaining({ replace: true, resetScroll: false }));
    });
});
