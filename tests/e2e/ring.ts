import type { Locator, Page } from '@playwright/test';

import { RING_DESKTOP, RING_MOBILE, ringPosition, ringStepWidth } from '../../src/components/home/ringGeometry';

// Помічники кільця постерів: CSS (`home-ring.spec.ts`) і 3D (`ring-scene.spec.ts`)
// мають ті самі розміри. `stage` — елемент із центром у центрі кільця.

const SLOTS = 10;
const TILT = (8 * Math.PI) / 180;

const size = (page: Page) => (page.viewportSize()!.width < 768 ? RING_MOBILE : RING_DESKTOP);

export const stepWidth = (page: Page) => ringStepWidth(size(page), SLOTS);

export const controls = (page: Page) => page.getByRole('group', { name: /^(Popular movies carousel|Карусель популярних фільмів)$/ });
export const next = (page: Page) => controls(page).getByRole('button', { name: 'Next movie' });

// Де на екрані центр постера, що за `steps` кроків від переднього. Похитування
// (±5°) — в межах самого постера.
export async function posterAt(page: Page, stage: Locator, steps = 0) {
    const ring = size(page);
    const box = (await stage.boundingBox())!;
    const { x, z } = ringPosition(steps, SLOTS, ring.radius);
    const zoom = (100 * ring.scale * ring.perspective) / (ring.perspective - z * Math.cos(TILT));

    return { x: box.x + box.width / 2 + x * zoom, y: box.y + box.height / 2 + z * Math.sin(TILT) * zoom };
}

// Перетягнути кільце мишею на `steps` кроків: ліворуч — додатне.
export async function drag(page: Page, stage: Locator, steps: number) {
    const { x, y } = await posterAt(page, stage);

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - steps * stepWidth(page), y, { steps: 8 });
    await page.mouse.up();
}
