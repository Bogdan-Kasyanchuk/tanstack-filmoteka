import type { Page } from '@playwright/test';

// Білий піксель: з ним текст поверх кадру має найгірший контраст із можливих.
const WHITE = '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="100%" height="100%" fill="#fff"/></svg>';

// Замість картинок TMDB і кадрів YouTube — біла картинка: тест не ходить у
// мережу й не залежить від того, що саме на кадрі.
export async function serveImages(page: Page) {
    await page.route(/^https:\/\/(image\.tmdb\.org|i\.ytimg\.com)\//, route => route.fulfill({
        body: WHITE,
        contentType: 'image/svg+xml',
        headers: { 'Access-Control-Allow-Origin': '*' }
    }));
}
