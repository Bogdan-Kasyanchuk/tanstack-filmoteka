import type { CompilerOptions } from '@inlang/paraglide-js';

// Опції Paraglide в одному місці (design.md, D1). Їх беруть плагін у
// vite.config.ts і vitest.config.ts та scripts/compile-messages.ts, тож
// застосунок, тести й `yarn i18n:compile` компілюють повідомлення однаково.
export const paraglideOptions = {
    project: './project.inlang',
    outdir: './src/paraglide',
    // Мова — лише з URL, інакше основна. Без `cookie` і `preferredLanguage`:
    // з ними middleware додає `Vary: Cookie, Accept-Language`, і CDN уже не
    // може кешувати документ за самою адресою, а одна адреса давала б різним
    // людям різні сторінки (паритет зі старим `localeDetection: false`).
    strategy: [ 'url', 'baseLocale' ],
    // Інакше `localizeHref('/', { locale: 'uk' })` дає `/uk/`. TanStack Router
    // теж без кінцевого слеша — обидва згодні щодо канонічної адреси.
    trailingSlash: 'never',
    // Файли на диску з `.d.ts`: tsc, ESLint і Vitest бачать типізовані `m.*`
    // без запущеного Vite (вбудований у 3.x `virtual-modules` живе лише в ньому).
    outputStructure: 'message-modules',
    emitTsDeclarations: true
} satisfies CompilerOptions;
