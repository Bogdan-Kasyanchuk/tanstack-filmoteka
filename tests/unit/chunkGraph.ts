// Граф чанків клієнтської збірки (polish-a11y-perf, D9) — для бюджету коду в
// `tests/e2e/budget.spec.ts`. Читається із самих файлів: маніфесту Vite
// збірка Start у `dist/client` не лишає.

type Chunk = {
    // Вантажаться разом із чанком.
    imports: string[],
    // `import()` — коли до них дійде.
    lazy: string[]
};

export type ChunkGraph = Map<string, Chunk>;

const STATIC_IMPORT = /\b(?:from|import)\s*(["'`])\.\/([^"'`]+\.js)\1/g;
const LAZY_IMPORT = /\bimport\(\s*(["'`])\.\/([^"'`]+\.js)\1/g;

const names = (code: string, pattern: RegExp) => [ ...new Set([ ...code.matchAll(pattern) ].map(match => match[ 2 ]!)) ];

export function chunkGraph(files: Record<string, string>): ChunkGraph {
    return new Map(Object.entries(files).map(([ name, code ]) => [
        name,
        { imports: names(code, STATIC_IMPORT), lazy: names(code, LAZY_IMPORT) }
    ]));
}

// Вхідний чанк — той, що стоїть скриптом кожного документа в маніфесті Start
// (`dist/server/assets/_tanstack-start-manifest*`). За самим графом його не
// впізнати: спільне бандлер кладе в нього ж, тож сторінки його імпортують.
export function entryChunk(manifest: string) {
    const name = /\bsrc:\s*"\/assets\/([^"]+\.js)"/.exec(manifest)?.[ 1 ];

    if (!name) {
        throw new Error('No entry script in the Start manifest');
    }

    return name;
}

// Чанк і все, що він тягне статичними імпортами.
function withImports(graph: ChunkGraph, start: string) {
    const reached = new Set([ start ]);

    // Set, доповнений під час обходу, віддає й нові елементи.
    for (const name of reached) {
        for (const next of graph.get(name)?.imports ?? []) {
            reached.add(next);
        }
    }

    return [ ...reached ];
}

// Код, який вантажить кожна сторінка.
export function sharedChunks(graph: ChunkGraph, entry: string) {
    return withImports(graph, entry);
}

// Що сцена додає сторінці, на якій стоїть: без спільного коду й без того, що
// сторінка (чанк, де є `import('./XScene…')`) уже завантажила.
export function sceneChunks(graph: ChunkGraph, entry: string, scene: string) {
    const name = [ ...graph.keys() ].find(chunk => chunk.startsWith(`${ scene }-`));
    const page = [ ...graph ].find(([ , chunk ]) => name !== undefined && chunk.lazy.includes(name))?.[ 0 ];

    if (!name || !page) {
        throw new Error(`No lazy chunk of ${ scene }`);
    }

    const loaded = new Set([ ...sharedChunks(graph, entry), ...withImports(graph, page) ]);

    return withImports(graph, name).filter(chunk => !loaded.has(chunk));
}
