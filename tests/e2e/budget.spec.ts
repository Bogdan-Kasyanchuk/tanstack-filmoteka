import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { type ChunkGraph, chunkGraph, entryChunk, sceneChunks, sharedChunks } from '../unit/chunkGraph';

// spec performance-budget «Client code size» (polish-a11y-perf, D9): gzip-вага
// чанків продакшн-збірки. Проєкт `build`, поруч із `secrets.spec.ts`: обидва
// самі пишуть `dist/client`, тож ідуть в один потік.

const ASSETS = 'dist/client/assets';
const SERVER_ASSETS = 'dist/server/assets';
const KB = 1024;

const BUDGETS: { code: string, limit: number, chunks: (graph: ChunkGraph, entry: string) => string[] }[] = [
    { code: 'shared code', limit: 180, chunks: sharedChunks },
    { code: 'career map', limit: 225, chunks: (graph, entry) => sceneChunks(graph, entry, 'CareerMapScene') },
    { code: '404 scene', limit: 1040, chunks: (graph, entry) => sceneChunks(graph, entry, 'LostReelScene') }
];

let files: Record<string, string>;
let graph: ChunkGraph;
let entry: string;

test.beforeAll(() => {
    test.setTimeout(180_000);

    execFileSync('yarn', [ 'vite', 'build' ], {
        env: { ...process.env, TMDB_API_KEY: 'budget-dummy-key', APP_URL: 'https://filmoteka.test' },
        stdio: 'pipe'
    });

    files = Object.fromEntries(readdirSync(ASSETS)
        .filter(name => name.endsWith('.js'))
        .map(name => [ name, readFileSync(join(ASSETS, name), 'utf8') ]));
    graph = chunkGraph(files);

    const manifest = readdirSync(SERVER_ASSETS).find(name => name.startsWith('_tanstack-start-manifest'))!;

    entry = entryChunk(readFileSync(join(SERVER_ASSETS, manifest), 'utf8'));
});

for (const { code, limit, chunks } of BUDGETS) {
    test(`${ code } fits in ${ limit } KB`, () => {
        const weights = chunks(graph, entry)
            .map(name => ({ name, size: gzipSync(files[ name ]!).length / KB }))
            .sort((a, b) => b.size - a.size);
        const total = weights.reduce((sum, { size }) => sum + size, 0);
        const heaviest = weights.slice(0, 5).map(({ name, size }) => `${ name } ${ size.toFixed(1) }`).join(', ');

        expect(total, `${ code }: ${ total.toFixed(1) } KB of ${ limit } KB; the heaviest: ${ heaviest }`).toBeLessThanOrEqual(limit);
    });
}

test('shared code has no three.js', () => {
    const withThree = sharedChunks(graph, entry).filter(name => files[ name ]!.includes('WebGLRenderer'));

    expect(withThree).toEqual([]);
});
