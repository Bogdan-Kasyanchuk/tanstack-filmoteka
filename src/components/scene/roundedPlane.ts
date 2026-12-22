import { useEffect, useMemo } from 'react';
import { Shape, ShapeGeometry } from 'three';

// Площина постера для сцен. Імпортують лише `*Scene.tsx`: тут three.js.

// Прямокутник із заокругленими кутами й центром у нулі. `ShapeGeometry` бере за
// UV самі координати — перераховуємо їх у 0…1, щоб картинка лягла на весь постер.
export function roundedPlane(width: number, height: number, radius: number) {
    const right = width / 2;
    const top = height / 2;
    const shape = new Shape();

    shape.absarc(right - radius, top - radius, radius, 0, Math.PI / 2);
    shape.absarc(radius - right, top - radius, radius, Math.PI / 2, Math.PI);
    shape.absarc(radius - right, radius - top, radius, Math.PI, 1.5 * Math.PI);
    shape.absarc(right - radius, radius - top, radius, 1.5 * Math.PI, 2 * Math.PI);

    const geometry = new ShapeGeometry(shape, 8);
    const uv = geometry.getAttribute('uv');

    for (let index = 0; index < uv.count; index++) {
        uv.setXY(index, uv.getX(index) / width + 0.5, uv.getY(index) / height + 0.5);
    }

    return geometry;
}

// Одна площина на всі постери. Створено не fiber'ом, тож і звільняємо самі.
export function useRoundedPlane(width: number, height: number, radius: number) {
    const geometry = useMemo(() => roundedPlane(width, height, radius), [ width, height, radius ]);

    useEffect(() => {
        return () => {
            geometry.dispose();
        };
    }, [ geometry ]);

    return geometry;
}
