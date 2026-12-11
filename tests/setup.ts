import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll } from 'vitest';

// Обробників TMDB ще немає — вони з'являться у зміні 2 (`server.use(...)` у тестах).
// `onUnhandledFrame: 'error'` не дає тесту непомітно сходити в справжню мережу.
export const server = setupServer();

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
