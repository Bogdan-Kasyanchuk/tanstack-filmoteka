// Чи показувати пристрою 3D (r3f-foundation, D3; spec scene-3d «Devices that
// get the flat version»). Без three.js: код 3D вантажиться лише після «так».

export type DeviceSignals = {
    webgl2: boolean,
    // `null` тут і нижче — браузер не каже. Невідоме сцену не вимикає.
    renderer: string | null,
    // Гігабайти. Є лише в Chromium.
    memory: number | null,
    // Економія трафіку. Є лише в Chromium.
    saveData: boolean | null
};

export type SceneSupport = 'ok' | 'flat';

// WebGL малює процесор. Прапорця `failIfMajorPerformanceCaveat` не досить:
// Chromium пропускає з ним SwiftShader.
const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software|basic render/i;

const MIN_MEMORY = 2;

export function classifyDevice(signals: DeviceSignals): SceneSupport {
    const flat = !signals.webgl2
        || (signals.renderer !== null && SOFTWARE_RENDERER.test(signals.renderer))
        || (signals.memory !== null && signals.memory <= MIN_MEMORY)
        || signals.saveData === true;

    return flat ? 'flat' : 'ok';
}

// Нестандартні поля, яких немає в типах DOM.
type ChromiumNavigator = Navigator & {
    deviceMemory?: number,
    connection?: { saveData?: boolean }
};

function readWebgl(): Pick<DeviceSignals, 'webgl2' | 'renderer'> {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });

    if (!gl) {
        return { webgl2: false, renderer: null };
    }

    // Firefox справжню назву дає через `RENDERER`, решта — через розширення.
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer: unknown = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);

    // Кількість контекстів на сторінку обмежена — пробний звільняємо одразу.
    gl.getExtension('WEBGL_lose_context')?.loseContext();

    return { webgl2: true, renderer: typeof renderer === 'string' ? renderer : null };
}

function readSignals(): DeviceSignals {
    const { deviceMemory, connection } = navigator as ChromiumNavigator;

    return {
        ...readWebgl(),
        memory: deviceMemory ?? null,
        saveData: connection?.saveData ?? null
    };
}

let cached: SceneSupport | undefined;

// Відповідь одна до перезавантаження сторінки: пробний контекст недешевий, а
// пристрій за цей час не міняється.
export function sceneSupport() {
    cached ??= classifyDevice(readSignals());

    return cached;
}
