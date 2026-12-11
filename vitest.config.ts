import babel from '@rolldown/plugin-babel';
import viteReact, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Окремо від vite.config.ts: плагін Start у тестах не потрібен (design.md, D9).
// Компілятор лишаємо, щоб компоненти в тестах поводились як у застосунку.
export default defineConfig({
    resolve: {
        tsconfigPaths: true
    },
    plugins: [
        viteReact(),
        babel({
            presets: [
                reactCompilerPreset()
            ]
        })
    ],
    test: {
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
                        'scripts/**/*.test.ts'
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
