import { expect, test } from 'vitest';

import { env } from '@/env.server';

// Обробник за замовчуванням із tests/setup.ts: справжній fetch, відповідає MSW.
test('TMDB answers known requests with fixtures', async () => {
    const response = await fetch(`${ env.TMDB_API_URL }/movie/popular?language=uk-UA&page=1&api_key=test-key`);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ page: 1, results: expect.any(Array) });
});

test('TMDB answers unknown requests with 404 status_code 34', async () => {
    const response = await fetch(`${ env.TMDB_API_URL }/account?api_key=test-key`);

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ status_code: 34 });
});
