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
export default defineConfig({
    resolve: {
        tsconfigPaths: true
    },
    server: {
        port: 3000
    },
    plugins: [
        validateEnvOnDevStart(),
        tailwindcss(),
        paraglideVitePlugin(paraglideOptions),
        tanstackStart(),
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
});
