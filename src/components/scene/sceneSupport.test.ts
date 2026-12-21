import { describe, expect, test } from 'vitest';

import { type DeviceSignals, classifyDevice } from './sceneSupport';

// spec scene-3d «Devices that get the flat version» (r3f-foundation, D3).

const CAPABLE: DeviceSignals = {
    webgl2: true,
    renderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)',
    memory: 8,
    saveData: false
};

describe('classifyDevice', () => {
    test('a capable device gets the scene', () => {
        expect(classifyDevice(CAPABLE)).toBe('ok');
    });

    test('no WebGL 2', () => {
        expect(classifyDevice({ ...CAPABLE, webgl2: false })).toBe('flat');
    });

    test.each([
        'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
        'llvmpipe (LLVM 17.0.6, 256 bits)',
        'softpipe',
        'Apple Software Renderer',
        'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)'
    ])('software rendering: %s', renderer => {
        expect(classifyDevice({ ...CAPABLE, renderer })).toBe('flat');
    });

    test('Safari hides the model behind «Apple GPU» — still a real one', () => {
        expect(classifyDevice({ ...CAPABLE, renderer: 'Apple GPU' })).toBe('ok');
    });

    test('2 GB of memory or less', () => {
        expect(classifyDevice({ ...CAPABLE, memory: 2 })).toBe('flat');
        expect(classifyDevice({ ...CAPABLE, memory: 0.5 })).toBe('flat');
        expect(classifyDevice({ ...CAPABLE, memory: 4 })).toBe('ok');
    });

    test('data saver', () => {
        expect(classifyDevice({ ...CAPABLE, saveData: true })).toBe('flat');
    });

    test('signals the browser does not expose do not turn the scene off', () => {
        expect(classifyDevice({ webgl2: true, renderer: null, memory: null, saveData: null })).toBe('ok');
    });
});
