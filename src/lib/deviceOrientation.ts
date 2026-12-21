// Доступ до датчика орієнтації (poster-tilt, D4).

// `requestPermission` мають iOS / iPadOS і свіжий Chromium; у типах DOM його
// немає.
type OrientationApi = {
    requestPermission?: () => Promise<string>
};

// `needs-tap` — система покаже запит, але лише з дотику користувача.
export type OrientationAccess = 'granted' | 'denied' | 'needs-tap';

function orientationApi() {
    return (globalThis as { DeviceOrientationEvent?: OrientationApi }).DeviceOrientationEvent;
}

export function hasOrientationSensor() {
    return orientationApi() !== undefined;
}

// Питає дозвіл там, де він потрібен. Два способи виклику:
// - без дотику — тиха спроба: система віддає вже прийняте рішення, а коли його
//   немає, нічого не показує (`needs-tap`): iOS відхиляє проміс, Chromium
//   відповідає `prompt`;
// - прямо в обробнику `click` — система показує запит. До `requestPermission` тут
//   немає жодного `await`: після нього браузер уже не бачить дотику.
export async function requestOrientationAccess(): Promise<OrientationAccess> {
    const api = orientationApi();

    if (!api) {
        return 'denied';
    }

    if (!api.requestPermission) {
        return 'granted';
    }

    try {
        const answer = await api.requestPermission();

        return answer === 'granted' || answer === 'denied' ? answer : 'needs-tap';
    } catch {
        return 'needs-tap';
    }
}
