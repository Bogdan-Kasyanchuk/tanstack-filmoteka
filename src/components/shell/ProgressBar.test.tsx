import {
    Outlet,
    RouterProvider,
    createMemoryHistory,
    createRootRoute,
    createRoute,
    createRouter
} from '@tanstack/react-router';
import { act, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import ProgressBar from './ProgressBar';

// Requirement Navigation progress (specs/app-shell; D4). Лінія — від стану
// роутера: є, поки `status === 'pending'`, і зникає після переходу.

function setup() {
    let release = () => {};
    const gate = new Promise<void>(resolve => {
        release = resolve;
    });

    const rootRoute = createRootRoute({
        component: () => (
            <>
                <ProgressBar />
                <Outlet />
            </>
        )
    });
    const routeTree = rootRoute.addChildren([
        createRoute({ getParentRoute: () => rootRoute, path: '/', component: () => <p>Home</p> }),
        createRoute({ getParentRoute: () => rootRoute, path: '/slow', loader: () => gate, component: () => <p>Slow</p> })
    ]);
    const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: [ '/' ] }) });

    return { router, release };
}

test('no line while the router is idle', async () => {
    const { router } = setup();

    await router.load();
    render(<RouterProvider router={ router } />);

    expect(await screen.findByText('Home')).toBeInTheDocument();
    expect(screen.queryByTestId('navigation-progress')).not.toBeInTheDocument();
});

test('a hidden line while navigation is pending, gone when it resolves', async () => {
    const { router, release } = setup();

    await router.load();
    render(<RouterProvider router={ router } />);
    await screen.findByText('Home');

    let navigation: Promise<void> = Promise.resolve();

    act(() => {
        navigation = router.navigate({ to: '/slow' } as never);
    });

    expect(await screen.findByTestId('navigation-progress')).toHaveAttribute('aria-hidden', 'true');

    await act(async () => {
        release();
        await navigation;
    });

    expect(await screen.findByText('Slow')).toBeInTheDocument();
    expect(screen.queryByTestId('navigation-progress')).not.toBeInTheDocument();
});
