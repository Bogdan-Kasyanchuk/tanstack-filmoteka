import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// Сценарій «Key absent from client assets» (specs/document-shell).
// Браузер не потрібен — це перевірка продакшн-збірки, тому лише в одному проекті.

const PROBE = '__leak_probe__';
const CLIENT_DIR = 'dist/client';

function filesIn(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
        const path = join(dir, entry.name);

        return entry.isDirectory() ? filesIn(path) : [ path ];
    });
}

test('TMDB key never reaches client assets', async () => {
    test.skip(test.info().project.name !== 'chromium', 'build check runs once');
    test.setTimeout(180_000);

    execFileSync('yarn', [ 'vite', 'build', '--sourcemap' ], {
        env: { ...process.env, TMDB_API_KEY: PROBE, APP_URL: 'https://filmoteka.test' },
        stdio: 'pipe'
    });

    const leaks = filesIn(CLIENT_DIR).filter(file => readFileSync(file).includes(PROBE));

    expect(filesIn(CLIENT_DIR).length).toBeGreaterThan(0);
    expect(leaks).toEqual([]);
});
