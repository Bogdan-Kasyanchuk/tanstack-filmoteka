import { extend } from '@react-three/fiber';
import {
    AmbientLight,
    BoxGeometry,
    BufferAttribute,
    BufferGeometry,
    Group,
    InstancedMesh,
    LineBasicMaterial,
    LineSegments,
    Mesh,
    MeshBasicMaterial,
    MeshLambertMaterial,
    MeshStandardMaterial,
    Object3D,
    PerspectiveCamera,
    SphereGeometry,
    SpotLight,
    Sprite,
    SpriteMaterial
} from 'three';

// Класи three.js, з яких fiber будує теги сцен: `<mesh>` — це `Mesh` звідси
// (polish-a11y-perf, D6). `<Canvas>` реєстрував би весь three.js, і бандлер
// нічого б не викинув. Новий тег у сцені — новий рядок тут: забутий
// ловить `catalogue.test.ts`.
//
// `Group` і `PerspectiveCamera` потрібні ще й drei, `Object3D` — rapier.
export const catalogue = {
    AmbientLight,
    BoxGeometry,
    BufferAttribute,
    BufferGeometry,
    Group,
    InstancedMesh,
    LineBasicMaterial,
    LineSegments,
    Mesh,
    MeshBasicMaterial,
    MeshLambertMaterial,
    MeshStandardMaterial,
    Object3D,
    PerspectiveCamera,
    SphereGeometry,
    SpotLight,
    Sprite,
    SpriteMaterial
};

extend(catalogue);
