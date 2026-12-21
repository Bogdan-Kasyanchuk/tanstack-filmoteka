import { afterEach, describe, expect, test, vi } from 'vitest';

import { hasOrientationSensor, requestOrientationAccess } from './deviceOrientation';

// Файл іде в node: `DeviceOrientationEvent` є лише там, де його поставив тест.
afterEach(() => {
    vi.unstubAllGlobals();
});

function stubPermission(requestPermission: () => Promise<string>) {
    vi.stubGlobal('DeviceOrientationEvent', class {
        static requestPermission = requestPermission;
    });
}

describe('hasOrientationSensor', () => {
    test('follows the presence of the API', () => {
        expect(hasOrientationSensor()).toBe(false);

        vi.stubGlobal('DeviceOrientationEvent', class {});

        expect(hasOrientationSensor()).toBe(true);
    });
});

describe('requestOrientationAccess', () => {
    test('no API — denied', async () => {
        await expect(requestOrientationAccess()).resolves.toBe('denied');
    });

    test('API without requestPermission — granted at once', async () => {
        vi.stubGlobal('DeviceOrientationEvent', class {});

        await expect(requestOrientationAccess()).resolves.toBe('granted');
    });

    test('passes the answer of the system', async () => {
        stubPermission(() => Promise.resolve('granted'));

        await expect(requestOrientationAccess()).resolves.toBe('granted');

        stubPermission(() => Promise.resolve('denied'));

        await expect(requestOrientationAccess()).resolves.toBe('denied');
    });

    // iOS відхиляє запит без дотику, поки рішення немає.
    test('rejected without a gesture — a tap is needed, not an error', async () => {
        stubPermission(() => Promise.reject(new DOMException('gesture', 'NotAllowedError')));

        await expect(requestOrientationAccess()).resolves.toBe('needs-tap');
    });

    // Chromium у тому самому стані не відхиляє проміс, а відповідає `prompt`.
    test('undecided — a tap is needed, it is not a refusal', async () => {
        stubPermission(() => Promise.resolve('prompt'));

        await expect(requestOrientationAccess()).resolves.toBe('needs-tap');
    });

    // Інакше iOS не побачить дотику: до першого `await` усе має бути синхронним.
    test('asks synchronously, inside the tap handler', () => {
        const requestPermission = vi.fn(() => Promise.resolve('granted'));

        stubPermission(requestPermission);
        void requestOrientationAccess();

        expect(requestPermission).toHaveBeenCalledOnce();
    });
});
