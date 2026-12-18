import { createServer } from 'node:http';

import { lookup } from '../../fixtures/tmdb/lookup.ts';

import { scenario } from './scenarios.ts';

// Локальний TMDB для Playwright (design.md, D11): голий node:http поверх того
// самого lookup, що й MSW у Vitest. Окремий процес нічого не знає про
// застосунок — dev-сервер просто отримує TMDB_API_URL=http://localhost:3101/3.
//
//   node tests/e2e/tmdb-mock/server.ts
//
// Запускає його playwright.config.ts (webServer), вручну — лише для налагодження.

const PORT = Number(process.env.TMDB_MOCK_PORT ?? 3101);
const PREFIX = '/3/';

createServer((request, response) => {
    const url = new URL(request.url ?? '/', `http://localhost:${ PORT }`);
    const path = request.method === 'GET' && url.pathname.startsWith(PREFIX) ? url.pathname.slice(PREFIX.length) : '';
    const result = scenario(path, url.searchParams, other => lookup(other, url.searchParams)) ?? lookup(path, url.searchParams);

    response.writeHead(result.status, { 'Content-Type': 'application/json;charset=utf-8' });
    response.end(JSON.stringify(result.body));
}).listen(PORT, () => {
    // eslint-disable-next-line no-console -- єдиний вивід мок-сервера
    console.log(`TMDB mock on http://localhost:${ PORT }/3`);
});
