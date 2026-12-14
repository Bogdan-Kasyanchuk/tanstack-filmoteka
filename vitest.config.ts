import { paraglideVitePlugin } from '@inlang/paraglide-js';
import babel from '@rolldown/plugin-babel';
import viteReact, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

import { paraglideOptions } from './paraglide.options.ts';

// Окремо від vite.config.ts: плагін Start у тестах не потрібен (design.md, D9).
// Компілятор лишаємо, щоб компоненти в тестах поводились як у застосунку.
// Paraglide — щоб правка messages/*.json перекомпілювала тести в режимі стеження.
export default defineConfig({
    resolve: {
        tsconfigPaths: true
    },
    plugins: [
        paraglideVitePlugin(paraglideOptions),
        viteReact(),
        babel({
            presets: [
                reactCompilerPreset()
            ]
        })
    ],
    test: {
        // Модулі з `@/env.server` розбирають env під час імпорту. Значення тут,
        // щоб тести не ставили їх через vi.hoisted перед кожним імпортом.
        // TMDB_API_URL навмисно немає: тести ходять (через MSW) на адресу за замовчуванням.
        env: {
            TMDB_API_KEY: 'test-key',
            APP_URL: 'http://localhost:3000'
        },
        setupFiles: [
            './tests/setup.ts'
        ],
        projects: [
            {
                extends: true,
                test: {
                    name: 'node',
                    environment: 'node',
                    include: [
                        'src/**/*.test.ts',
                        'scripts/**/*.test.ts',
                        'tests/**/*.test.ts'
                    ]
                }
            },
            {
                extends: true,
                test: {
                    name: 'dom',
                    environment: 'jsdom',
                    include: [
                        'src/**/*.test.tsx',
                        'tests/unit/**/*.test.tsx'
                    ]
                }
            }
        ]
    }
});
