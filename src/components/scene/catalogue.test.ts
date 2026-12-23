import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { expect, test } from 'vitest';

import { catalogue } from './catalogue';

// Пропущений клас fiber помічає лише під час рендеру, а межа помилок тихо
// показала б плоску версію. `@react-three/test-renderer` реєструє весь three.js
// сам, тож тести сцен цього не ловлять (polish-a11y-perf, D6).

const COMPONENTS = 'src/components';

const sceneFiles = readdirSync(COMPONENTS, { recursive: true, encoding: 'utf8' })
    .filter(path => /(?:Scene|SceneCanvas)\.tsx$/.test(path));

const className = (tag: string) => tag[ 0 ]!.toUpperCase() + tag.slice(1);

test('every three.js tag of the scenes is in the catalogue', () => {
    // Решта тегів (`div`, `span`, `primitive`) — не класи three.js.
    const used = new Set(sceneFiles
        .flatMap(path => [ ...readFileSync(`${ COMPONENTS }/${ path }`, 'utf8').matchAll(/<([a-z][A-Za-z\d]*)/g) ])
        .map(match => className(match[ 1 ]!))
        .filter(name => name in THREE));

    expect(used).toContain('Mesh');
    expect([ ...used ].filter(name => !(name in catalogue))).toEqual([]);
});

test('classes that drei and rapier render themselves', () => {
    // `<PerspectiveCamera>`, `<Html>` — з drei; `<RigidBody>`, колайдери — з rapier.
    expect(Object.keys(catalogue)).toEqual(expect.arrayContaining([ 'PerspectiveCamera', 'Group', 'Object3D' ]));
});
