import { expect, test } from '@playwright/test';

// Перевірка інфраструктури (задача 4.2). Сценарії документа — document.spec.ts.
test('home page responds', async ({ page }) => {
    const response = await page.goto('/');

    expect(response?.status()).toBe(200);
});
