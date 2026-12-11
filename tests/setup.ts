import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll } from 'vitest';

import { tmdbHandler } from './msw/tmdb';

// TMDB відповідає фікстурами (tests/msw/tmdb.ts); тест перекриває його через
// `server.use(...)`, а `resetHandlers` після тесту повертає фікстури.
// `onUnhandledFrame: 'error'` не дає тесту непомітно сходити в справжню мережу.
export const server = setupServer(tmdbHandler);

beforeAll(() => {
    server.listen({ onUnhandledFrame: 'error' });
});

afterEach(() => {
    server.resetHandlers();
    cleanup();
});

afterAll(() => {
    server.close();
});
