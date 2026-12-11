// Воротар злиття специфікацій. Дельти зміни (`openspec/changes/<name>/specs/`)
// зливаються в головні (`openspec/specs/`) кроком синхронізації перед
// архівуванням. Інваріанта: у головних специфікаціях змінюється рівно те, що
// названо дельтою, і нічого понад це.
//
// Навіщо: `tsc` мовчить там, де ламається контракт із чужою системою — а тут
// чужа система це самі специфікації. Злиття заміною блоку вимоги цілком мовчки
// стирає сценарії, яких дельта не повторила; REMOVED, що спорожнює здатність,
// лишає файл з порожнім `## Requirements`; RENAMED легко зробити наполовину.
// Жодну з цих поломок не видно ні з коду, ні з помилки — тільки з порівняння
// з базою. Базу дає git: головні специфікації до злиття лежать у `HEAD`.
//
// Критерій готовності проєкту — «нічого з наявної поведінки не має зникнути
// мовчки». Специфікації це реєстр функціоналу, тож тиха втрата вимоги дорожча
// за тиху втрату коду: код зловить `tsc`, вимогу не зловить ніщо.

import { execFile } from 'node:child_process';
import * as nodeFs from 'node:fs/promises';
import * as nodePath from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const ROOT = process.cwd();
const CHANGES_DIR = nodePath.join(ROOT, 'openspec', 'changes');
const SPECS_DIR = nodePath.join(ROOT, 'openspec', 'specs');

const REQUIREMENT_MARK = '### Requirement: ';
const SCENARIO_MARK = '#### Scenario: ';

type Requirement = {
    name: string,
    body: string,
    scenarios: string[]
};

type DeltaOp =
    | { kind: 'ADDED', name: string, requirement: Requirement }
    | { kind: 'MODIFIED', name: string, requirement: Requirement }
    | { kind: 'REMOVED', name: string }
    | { kind: 'RENAMED', from: string, to: string };

type Capability = {
    path: string,
    deltaFile: string,
    ops: DeltaOp[]
};

/* eslint-disable no-console */
const fail = (line: string) => {
    console.error(`❌ ${ line }`);
};
const risk = (line: string) => {
    console.error(`⚠️  ${ line }`);
};
const note = (line: string) => {
    console.warn(line);
};
/* eslint-enable no-console */

/** Розбирає текст специфікації на вимоги. Усе до першої вимоги — заголовок. */
function parseRequirements(text: string): Requirement[] {
    const lines = text.split('\n');
    const starts: number[] = [];

    lines.forEach((line, index) => {
        if (line.startsWith(REQUIREMENT_MARK)) {
            starts.push(index);
        }
    });

    return starts.map((start, index) => {
        const end = starts[ index + 1 ] ?? lines.length;
        const chunk = lines.slice(start, end);
        const name = chunk[ 0 ]!.slice(REQUIREMENT_MARK.length).trim();

        const scenarios = chunk
            .filter(line => line.startsWith(SCENARIO_MARK))
            .map(line => line.slice(SCENARIO_MARK.length).trim());

        return {
            name,
            body: chunk.slice(1).join('\n').trim(),
            scenarios
        };
    });
}

/**
 * Розбирає дельту на операції. Секції — `## ADDED|MODIFIED|REMOVED|RENAMED
 * Requirements`; `## Purpose` та інша проза ігноруються, бо вони описують
 * здатність, а не змінюють вимоги.
 */
function parseDelta(text: string): DeltaOp[] {
    const lines = text.split('\n');
    const ops: DeltaOp[] = [];

    const sectionAt = new Map<number, string>();

    lines.forEach((line, index) => {
        const match = /^## (ADDED|MODIFIED|REMOVED|RENAMED) Requirements\s*$/.exec(line);

        if (match) {
            sectionAt.set(index, match[ 1 ]!);
        }
    });

    const bounds = [ ...sectionAt.keys() ].sort((a, b) => a - b);

    bounds.forEach((start, index) => {
        const kind = sectionAt.get(start)!;

        // Секція триває до наступної секції операцій або до наступного `## `.
        let end = bounds[ index + 1 ] ?? lines.length;

        for (let cursor = start + 1; cursor < end; cursor += 1) {
            if (lines[ cursor ]!.startsWith('## ')) {
                end = cursor;
                break;
            }
        }

        const chunk = lines.slice(start + 1, end).join('\n');

        if (kind === 'RENAMED') {
            // Формат OpenSpec: пари рядків `- FROM: \`### Requirement: X\``
            // і `- TO: \`### Requirement: Y\``.
            const from = [ ...chunk.matchAll(/^-\s*FROM:\s*`?### Requirement:\s*(.+?)`?\s*$/gm) ];
            const to = [ ...chunk.matchAll(/^-\s*TO:\s*`?### Requirement:\s*(.+?)`?\s*$/gm) ];

            from.forEach((match, pairIndex) => {
                const target = to[ pairIndex ];

                if (target) {
                    ops.push({ kind: 'RENAMED', from: match[ 1 ]!.trim(), to: target[ 1 ]!.trim() });
                }
            });

            return;
        }

        for (const requirement of parseRequirements(chunk)) {
            if (kind === 'REMOVED') {
                ops.push({ kind: 'REMOVED', name: requirement.name });
            } else {
                ops.push({ kind: kind as 'ADDED' | 'MODIFIED', name: requirement.name, requirement });
            }
        }
    });

    return ops;
}

/**
 * `\r\n` → `\n`. Порівняння нижче — байт у байт, а Windows-чекаут
 * (`core.autocrlf=true`) віддає робоче дерево в CRLF, тоді як `git show`
 * завжди повертає блоб як є, LF. Без нормалізації кожен рядок кожного файлу
 * виглядає зміненим, хоча вміст той самий.
 */
function normalizeLineEndings(text: string): string {
    return text.replace(/\r\n/g, '\n');
}

/** Вміст файлу в `HEAD`, або `null`, якщо його там не було. */
async function readFromHead(relativePath: string): Promise<string | null> {
    try {
        const { stdout } = await execFileAsync('git', [ 'show', `HEAD:${ relativePath }` ], { cwd: ROOT, maxBuffer: 32 * 1024 * 1024 });

        return normalizeLineEndings(stdout);
    } catch {
        return null;
    }
}

async function readOrNull(absolutePath: string): Promise<string | null> {
    try {
        return normalizeLineEndings(await nodeFs.readFile(absolutePath, 'utf8'));
    } catch {
        return null;
    }
}

/** Активні зміни — усе в `openspec/changes/`, крім архіву. */
async function activeChanges(): Promise<string[]> {
    const entries = await nodeFs.readdir(CHANGES_DIR, { withFileTypes: true });

    return entries
        .filter(entry => entry.isDirectory() && entry.name !== 'archive')
        .map(entry => entry.name);
}

/** Дельта-специфікації зміни разом із їхніми шляхами здатностей. */
async function readCapabilities(changeName: string): Promise<Capability[]> {
    const base = nodePath.join(CHANGES_DIR, changeName, 'specs');
    const found: Capability[] = [];

    let entries: string[];

    try {
        entries = await nodeFs.readdir(base, { recursive: true }) as string[];
    } catch {
        return [];
    }

    for (const entry of entries) {
        if (nodePath.basename(entry) !== 'spec.md') {
            continue;
        }

        const deltaFile = nodePath.join(base, entry);
        const text = normalizeLineEndings(await nodeFs.readFile(deltaFile, 'utf8'));

        found.push({
            path: nodePath.dirname(entry),
            deltaFile,
            ops: parseDelta(text)
        });
    }

    return found.sort((a, b) => a.path.localeCompare(b.path));
}

type Report = {
    structural: string[],
    risks: string[],
    drift: string[],
    pending: string[],
    synced: number
};

async function inspect(capability: Capability, report: Report): Promise<void> {
    const relative = nodePath.posix.join('openspec', 'specs', capability.path, 'spec.md');
    const mainFile = nodePath.join(SPECS_DIR, capability.path, 'spec.md');

    const baseText = await readFromHead(relative);
    const mainText = await readOrNull(mainFile);

    const base = new Map(parseRequirements(baseText ?? '').map(r => [ r.name, r ]));
    const main = new Map(parseRequirements(mainText ?? '').map(r => [ r.name, r ]));

    const named = new Set<string>();

    for (const op of capability.ops) {
        if (op.kind === 'RENAMED') {
            named.add(op.from);
            named.add(op.to);
        } else {
            named.add(op.name);
        }
    }

    for (const op of capability.ops) {
        const where = `${ capability.path }`;

        if (op.kind === 'ADDED') {
            if (base.has(op.name)) {
                report.structural.push(
                    `${ where }: «${ op.name }» позначена ADDED, але вже є в головній специфікації в HEAD — це MODIFIED`
                );
            }

            const current = main.get(op.name);

            if (current && current.body.trim() === op.requirement.body.trim()) {
                report.synced += 1;
            } else {
                report.pending.push(`${ where }: ADDED «${ op.name }» ще не в головній`);
            }

            continue;
        }

        if (op.kind === 'MODIFIED') {
            // MODIFIED може називати вимогу вже новим іменем з RENAMED тієї ж
            // дельти — так її й застосовує `applyCapability` (RENAMED першим),
            // тож база шукається й за старим.
            const renamed = capability.ops.find(
                (other): other is Extract<DeltaOp, { kind: 'RENAMED' }> => other.kind === 'RENAMED' && other.to === op.name
            );

            const baseline = base.get(op.name) ?? (renamed ? base.get(renamed.from) : undefined);

            if (!baseline) {
                report.structural.push(
                    `${ where }: «${ op.name }» позначена MODIFIED, але в головній специфікації в HEAD її немає — це ADDED`
                );
            }

            // Найтихіша поломка: дельта переказує не всі сценарії вимоги, і
            // заміна блоку цілком стирає решту. Помітно лише порівнянням.
            if (baseline) {
                const dropped = baseline.scenarios.filter(s => !op.requirement.scenarios.includes(s));

                if (dropped.length > 0) {
                    report.risks.push(
                        `${ where }: MODIFIED «${ op.name }» не переказує ${ dropped.length } сценарій(ів) `
                        + `головної — вони зникнуть зі злиттям: ${ dropped.map(s => `«${ s }»`).join(', ') }. `
                        + 'Якщо це навмисно — --allow-scenario-drop'
                    );
                }
            }

            const current = main.get(op.name);

            if (!current) {
                report.pending.push(`${ where }: MODIFIED «${ op.name }» — у головній вимоги немає зовсім`);
                continue;
            }

            if (current.body.trim() === op.requirement.body.trim()) {
                report.synced += 1;
            } else {
                report.pending.push(`${ where }: MODIFIED «${ op.name }» ще не злита`);
            }

            continue;
        }

        if (op.kind === 'REMOVED') {
            if (!base.has(op.name)) {
                report.structural.push(
                    `${ where }: «${ op.name }» позначена REMOVED, але в головній специфікації в HEAD її немає`
                );
            }

            if (main.has(op.name)) {
                report.pending.push(`${ where }: REMOVED «${ op.name }» ще на місці`);
            } else {
                report.synced += 1;
            }

            continue;
        }

        // RENAMED
        if (!base.has(op.from)) {
            report.structural.push(
                `${ where }: RENAMED з «${ op.from }», але такої вимоги в HEAD немає`
            );
        }

        if (main.has(op.from)) {
            report.pending.push(`${ where }: RENAMED «${ op.from }» → «${ op.to }» — стара назва ще на місці`);
        } else if (!main.has(op.to)) {
            report.pending.push(`${ where }: RENAMED «${ op.from }» → «${ op.to }» — нової назви ще немає`);
        } else {
            report.synced += 1;
        }
    }

    // Здатність, з якої зняли останню вимогу, має зникнути файлом, а не
    // лишитись порожнім `## Requirements`.
    const survives = [ ...base.keys() ].filter(name => {
        const removed = capability.ops.some(op => op.kind === 'REMOVED' && op.name === name);
        const renamed = capability.ops.some(op => op.kind === 'RENAMED' && op.from === name);

        return !removed && !renamed;
    });

    const adds = capability.ops.some(op => op.kind === 'ADDED' || op.kind === 'RENAMED');

    if (survives.length === 0 && !adds && mainText !== null && main.size === 0) {
        report.drift.push(
            `${ capability.path }: знято останню вимогу, але файл головної специфікації лишився порожнім — його треба видалити`
        );
    }

    // Дрейф: усе, чого дельта не називала, мусить лишитись байт у байт.
    for (const [ name, baseline ] of base) {
        if (named.has(name)) {
            continue;
        }

        const current = main.get(name);

        if (!current) {
            report.drift.push(`${ capability.path }: «${ name }» зникла з головної, хоча дельта її не знімала`);
            continue;
        }

        if (current.body.trim() !== baseline.body.trim()) {
            report.drift.push(`${ capability.path }: «${ name }» змінилась, хоча дельта її не називала`);
        }
    }

    for (const name of main.keys()) {
        if (!named.has(name) && !base.has(name)) {
            report.drift.push(`${ capability.path }: «${ name }» з'явилась у головній, і дельта її не додавала`);
        }
    }
}

type SpecDoc = {
    header: string,
    blocks: { name: string, text: string }[]
};

/** Специфікація як заголовок плюс блоки вимог — форма, у якій її можна правити. */
function parseDoc(text: string): SpecDoc {
    const lines = text.split('\n');
    const starts: number[] = [];

    lines.forEach((line, index) => {
        if (line.startsWith(REQUIREMENT_MARK)) {
            starts.push(index);
        }
    });

    const header = lines.slice(0, starts[ 0 ] ?? lines.length).join('\n');

    const blocks = starts.map((start, index) => {
        const end = starts[ index + 1 ] ?? lines.length;
        const chunk = lines.slice(start, end).join('\n');

        return { name: chunk.split('\n')[ 0 ]!.slice(REQUIREMENT_MARK.length).trim(), text: chunk };
    });

    return { header, blocks };
}

function renderDoc(doc: SpecDoc): string {
    const body = doc.blocks.map(block => block.text.replace(/\s+$/, '')).join('\n\n');

    return `${ doc.header.replace(/\s+$/, '') }\n\n${ body }\n`;
}

/** Секція `## Purpose` дельти — потрібна, коли здатність створюється вперше. */
function purposeOf(deltaText: string): string | null {
    const lines = deltaText.split('\n');
    const start = lines.findIndex(line => /^## Purpose\s*$/.test(line));

    if (start < 0) {
        return null;
    }

    let end = lines.length;

    for (let cursor = start + 1; cursor < lines.length; cursor += 1) {
        if (lines[ cursor ]!.startsWith('## ')) {
            end = cursor;
            break;
        }
    }

    return lines.slice(start, end).join('\n').replace(/\s+$/, '');
}

/**
 * Застосовує операції дельти до головної специфікації. Порядок не довільний:
 * RENAMED іде першим, бо MODIFIED може називати вимогу вже новим іменем, а
 * ADDED — останнім, щоб нові вимоги ставали в кінець.
 *
 * Ідемпотентно: повторний прогін нічого не міняє, бо кожна операція звіряється
 * з фактичним станом файлу, а не з тим, чи її вже робили.
 */
async function applyCapability(capability: Capability): Promise<string[]> {
    const mainFile = nodePath.join(SPECS_DIR, capability.path, 'spec.md');
    const existing = await readOrNull(mainFile);
    const done: string[] = [];

    const deltaText = normalizeLineEndings(await nodeFs.readFile(capability.deltaFile, 'utf8'));

    const doc = existing !== null
        ? parseDoc(existing)
        : {
            header: [
                `# ${ nodePath.basename(capability.path) } Specification`,
                '',
                purposeOf(deltaText) ?? '## Purpose',
                '',
                '## Requirements'
            ].join('\n'),
            blocks: []
        };

    const find = (name: string) => doc.blocks.findIndex(block => block.name === name);

    for (const op of capability.ops) {
        if (op.kind !== 'RENAMED') {
            continue;
        }

        const index = find(op.from);

        if (index >= 0) {
            const block = doc.blocks[ index ]!;
            const rest = block.text.split('\n').slice(1).join('\n');

            doc.blocks[ index ] = { name: op.to, text: `${ REQUIREMENT_MARK }${ op.to }\n${ rest }` };
            done.push(`перейменовано «${ op.from }» → «${ op.to }»`);
        }
    }

    for (const op of capability.ops) {
        if (op.kind !== 'MODIFIED') {
            continue;
        }

        const index = find(op.name);
        const text = `${ REQUIREMENT_MARK }${ op.name }\n\n${ op.requirement.body }`;

        if (index >= 0 && doc.blocks[ index ]!.text.replace(/\s+$/, '') !== text) {
            doc.blocks[ index ] = { name: op.name, text };
            done.push(`оновлено «${ op.name }»`);
        }
    }

    for (const op of capability.ops) {
        if (op.kind !== 'REMOVED') {
            continue;
        }

        const index = find(op.name);

        if (index >= 0) {
            doc.blocks.splice(index, 1);
            done.push(`знято «${ op.name }»`);
        }
    }

    for (const op of capability.ops) {
        if (op.kind !== 'ADDED') {
            continue;
        }

        const text = `${ REQUIREMENT_MARK }${ op.name }\n\n${ op.requirement.body }`;
        const index = find(op.name);

        if (index >= 0) {
            if (doc.blocks[ index ]!.text.replace(/\s+$/, '') !== text) {
                doc.blocks[ index ] = { name: op.name, text };
                done.push(`оновлено «${ op.name }»`);
            }
        } else {
            doc.blocks.push({ name: op.name, text });
            done.push(`додано «${ op.name }»`);
        }
    }

    // Здатність без жодної вимоги не лишається порожнім файлом — вона зникає.
    if (doc.blocks.length === 0) {
        if (existing !== null) {
            await nodeFs.rm(mainFile, { force: true });

            const dir = nodePath.dirname(mainFile);
            const rest = await nodeFs.readdir(dir).catch(() => [ 'keep' ]);

            if (rest.length === 0) {
                await nodeFs.rm(dir, { recursive: true, force: true });
            }

            done.push('здатність лишилась без вимог — файл видалено');
        }

        return done;
    }

    if (done.length > 0) {
        await nodeFs.mkdir(nodePath.dirname(mainFile), { recursive: true });
        await nodeFs.writeFile(mainFile, renderDoc(doc), 'utf8');
    }

    return done;
}

async function checkSpecsMerge(): Promise<void> {
    const args = process.argv.slice(2);
    const verify = args.includes('--verify');
    const apply = args.includes('--apply');
    const allowScenarioDrop = args.includes('--allow-scenario-drop');

    const changeFlag = args.indexOf('--change');
    let changeName = changeFlag >= 0 ? args[ changeFlag + 1 ] : undefined;

    if (!changeName) {
        const active = await activeChanges();

        if (active.length === 0) {
            note('✅ Активних змін немає — зливати нічого.');

            return;
        }

        if (active.length > 1) {
            fail(`Активних змін кілька: ${ active.join(', ' ) }. Назвіть потрібну: yarn specs:check --change <name>`);
            process.exit(1);
        }

        changeName = active[ 0 ]!;
    }

    const capabilities = await readCapabilities(changeName);

    if (capabilities.length === 0) {
        note(`✅ Зміна «${ changeName }» дельта-специфікацій не має — зливати нічого.`);

        return;
    }

    const report: Report = { structural: [], risks: [], drift: [], pending: [], synced: 0 };

    for (const capability of capabilities) {
        await inspect(capability, report);
    }

    const total = capabilities.reduce((sum, capability) => sum + capability.ops.length, 0);

    note(`Зміна «${ changeName }»: ${ capabilities.length } здатність(ей), ${ total } операцій, злито ${ report.synced }.`);

    for (const line of report.structural) {
        fail(line);
    }

    for (const line of report.drift) {
        fail(line);
    }

    for (const line of report.risks) {
        risk(line);
    }

    if (!verify && !apply) {
        for (const line of report.pending) {
            note(`•  ${ line }`);
        }
    }

    // Структурна помилка й дрейф фатальні завжди: вони означають, що дельта
    // або результат злиття суперечать базі, а не що крок ще не зроблено.
    if (report.structural.length > 0 || report.drift.length > 0) {
        fail(
            `\nПомилок: ${ report.structural.length + report.drift.length }. `
            + 'Головні специфікації розійшлися з дельтами — архівувати не можна.'
        );
        process.exit(1);
    }

    if (apply) {
        // Злиття не робиться наосліп: воно міняє реєстр функціоналу, тож
        // кожна причина, через яку `--verify` сказав би «ні», спиняє і його.
        if (report.risks.length > 0 && !allowScenarioDrop) {
            fail(
                `\nЗниклих сценаріїв: ${ report.risks.length }. Заміна блоку їх зітре. `
                + 'Або дельта має переказати вимогу повністю, або, якщо зняття навмисне, '
                + '--apply --allow-scenario-drop.'
            );
            process.exit(1);
        }

        let touched = 0;

        for (const capability of capabilities) {
            const done = await applyCapability(capability);

            if (done.length === 0) {
                continue;
            }

            touched += done.length;
            note(`\n${ capability.path }:`);

            for (const line of done) {
                note(`  • ${ line }`);
            }
        }

        note(
            touched === 0
                ? '\n✅ Головні специфікації вже відповідають дельтам — міняти нічого.'
                : `\n✅ Застосовано операцій: ${ touched }. Тепер воротар: yarn specs:check --verify`
        );

        return;
    }

    if (verify) {
        if (report.pending.length > 0) {
            for (const line of report.pending) {
                fail(line);
            }

            fail(`\nНе злито: ${ report.pending.length }. Синхронізація не завершена — архівувати не можна.`);
            process.exit(1);
        }

        if (report.risks.length > 0 && !allowScenarioDrop) {
            fail(
                `\nЗниклих сценаріїв: ${ report.risks.length }. Або дельта має переказати їх повністю, `
                + 'або, якщо зняття навмисне, повторіть із --allow-scenario-drop.'
            );
            process.exit(1);
        }

        note(`✅ Злиття повне: ${ report.synced } операцій, дрейфу немає.`);

        return;
    }

    note(
        report.pending.length > 0
            ? `\nЗалишилось злити: ${ report.pending.length }.`
            : '\n✅ Усе злито. Перевірка після злиття: yarn specs:check --verify'
    );
}

void checkSpecsMerge();
