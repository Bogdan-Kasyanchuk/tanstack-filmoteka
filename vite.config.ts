import { paraglideVitePlugin } from '@inlang/paraglide-js';
import netlify from '@netlify/vite-plugin-tanstack-start';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact, { reactCompilerPreset } from '@vitejs/plugin-react';
import { type Plugin, defineConfig } from 'vite';

import { paraglideOptions } from './paraglide.options.ts';

// У dev Vite вантажить src/server.ts ліниво, на першому запиті, тож без цього
// плагіна поганий env видно лише як 500. Тут перевірка йде одразу на старті
// `yarn dev`. До цього моменту Start уже переклав .env у process.env
// (свій плагін load-env, хук configResolved). Розбір — сам імпорт модуля.
function validateEnvOnDevStart(): Plugin {
    return {
        name: 'filmoteka:validate-env',
        apply: 'serve',
        async configureServer() {
            await import('./src/env.server.ts');
        }
    };
}

// Порядок плагінів важливий (design.md, D4):
// - paraglideVitePlugin() — до tanstackStart(), як у прикладі TanStack
//   start-i18n-paraglide: повідомлення скомпільовані до того, як Start
//   розбирає роути, що їх імпортують (i18n-routing, D1);
// - tanstackStart() стоїть до viteReact() — вимога документації Start;
// - babel з React Compiler іде після viteReact(), як у плейграунді R3F;
// - netlify() — останній: готує збірку під функції Netlify й емулює платформу в dev.
export default defineConfig(({ command }) => ({
    resolve: {
        tsconfigPaths: true
    },
    server: {
        port: 3000
    },
    optimizeDeps: {
        // Сцени вантажаться ліниво: без цього dev-сервер знаходив би three.js
        // лише на першому відкритті сцени й перезавантажував би сторінку
        // (r3f-foundation, D8).
        include: [
            '@react-three/drei',
            '@react-three/fiber',
            '@react-three/rapier',
            'three'
        ]
    },
    plugins: [
        validateEnvOnDevStart(),
        tailwindcss(),
        paraglideVitePlugin({
            ...paraglideOptions,
            // Dev-сервер — повідомлення одним модулем на мову: з `message-modules`
            // браузер вантажив кожне окремо (160 з 325 запитів на `/`). Збірці
            // лишаються модулі на повідомлення — так бандлер вирізає невживані.
            // Обидві розкладки — файли з `.d.ts`, тож tsc і ESLint їх бачать.
            outputStructure: command === 'serve' ? 'locale-modules' : paraglideOptions.outputStructure
        }),
        tanstackStart({
            // three.js — лише в браузері. Netlify склеює серверну збірку в один
            // файл, і код лінивих сцен виконується на старті функції, а
            // `three.cjs` робить require(esm), вимкнений в AWS Lambda: падав
            // увесь сайт. Сцена без `createClientOnlyFn` валить `yarn build`.
            importProtection: {
                server: {
                    specifiers: [ /^three(\/|$)/, /^@react-three\// ]
                }
            }
        }),
        viteReact(),
        babel({
            presets: [
                reactCompilerPreset()
            ]
        }),
        netlify({
            dev: {
                // Edge-функцій у проекті немає. Їхня емуляція запускає локальний
                // deno і, якщо той не стартує, валить увесь `vite dev`.
                edgeFunctions: {
                    enabled: false
                }
            }
        })
    ]
}));
