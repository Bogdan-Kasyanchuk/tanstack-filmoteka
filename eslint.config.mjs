// Порт jackpot-sounds/eslint.config.mjs (design.md, D3): без Next-правил,
// + react, react-hooks 7 (правила React Compiler), TanStack Router і Query.
import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import pluginQuery from '@tanstack/eslint-plugin-query';
import pluginRouter from '@tanstack/eslint-plugin-router';
import { defineConfig, globalIgnores } from 'eslint/config';
import importPlugin from 'eslint-plugin-import';
import perfectionist from 'eslint-plugin-perfectionist';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tsEslint from 'typescript-eslint';

// Назва файлу — межа бандла (r3f-foundation, D1): three.js імпортують лише
// `*Scene.tsx`, файли полотна в `src/components/scene/` і їхні тести, решта
// потрапляє в спільні чанки. `Scene.tsx` під маску теж підпадає, але це
// DOM-половина без three.js.
const SCENE_FILES = [
    '**/*Scene.tsx',
    '**/*Scene.test.tsx',
    '**/SceneCanvas.tsx',
    '**/SceneCanvas.test.tsx',
    '**/scene/CanvasRoot.tsx',
    '**/scene/CanvasRoot.test.tsx',
    '**/scene/catalogue.ts',
    '**/scene/catalogue.test.ts',
    '**/scene/roundedPlane.ts',
    '**/scene/roundedPlane.test.ts',
    // Звіряє CSS-числа рамок з камерою three.js; сам `reelLayout.ts` — без нього.
    '**/shell/reelLayout.test.ts'
];

const DOM_SCENE_FILES = [
    '**/Scene.tsx',
    '**/Scene.test.tsx'
];

const THREE_PATTERN = {
    group: [ 'three', 'three/*', '@react-three/*' ],
    allowTypeImports: true,
    message: 'three.js — лише у файлах сцен (список — SCENE_FILES у eslint.config.mjs): інакше він потрапить у спільний бандл.'
};

const noThree = {
    '@typescript-eslint/no-restricted-imports': [
        'error',
        {
            patterns: [ THREE_PATTERN ]
        }
    ]
};

// Повний zod лишається на сервері: схеми відповідей TMDB, env, `fetchTmdb`.
// Решта потрапляє в браузер, і один його імпорт повернув би у спільний код
// ~17 KB gzip (polish-a11y-perf, D7).
const SERVER_ZOD_FILES = [
    'src/tmdb/schemas/**',
    '**/*.server.ts',
    '**/*.test.{ts,tsx}'
];

const noThreeNoZod = {
    '@typescript-eslint/no-restricted-imports': [
        'error',
        {
            paths: [
                {
                    name: 'zod',
                    allowTypeImports: true,
                    message: 'У браузері — `import * as z from \'zod/mini\'`: повний zod утричі важчий.'
                }
            ],
            patterns: [ THREE_PATTERN ]
        }
    ]
};

const eslintConfig = defineConfig([
    js.configs.recommended,
    tsEslint.configs.recommended,
    react.configs.flat.recommended,
    react.configs.flat[ 'jsx-runtime' ],
    reactHooks.configs.flat[ 'recommended-latest' ],
    pluginRouter.configs[ 'flat/react-recommended-type-checked' ],
    pluginQuery.configs[ 'flat/recommended' ],
    {
        files: [
            '**/*.{ts,tsx,mjs}'
        ],

        plugins: {
            import: importPlugin
        },

        settings: {
            react: {
                version: '19'
            }
        },

        languageOptions: {
            ecmaVersion: 2024,
            globals: {
                ...globals.browser,
                ...globals.node
            },
            parser: tsEslint.parser,
            parserOptions: {
                projectService: {
                    allowDefaultProject: [
                        'eslint.config.mjs'
                    ]
                },
                tsconfigRootDir: import.meta.dirname
            }
        },

        rules: {
            'no-console': [
                'error'
            ],

            'no-alert': [
                'error'
            ],
            'no-debugger': [
                'error'
            ],

            'curly': [
                'error'
            ],

            'no-cond-assign': [
                'off'
            ],

            '@typescript-eslint/dot-notation': [
                'error'
            ],

            '@typescript-eslint/no-explicit-any': 'off',

            '@typescript-eslint/no-non-null-assertion': [
                'off'
            ],

            '@typescript-eslint/no-require-imports': 'off',

            '@typescript-eslint/no-this-alias': [
                'off'
            ],

            'no-unused-vars': [
                'off'
            ],

            '@typescript-eslint/no-unused-vars': [
                'error',
                {
                    argsIgnorePattern: '^_',
                    caughtErrorsIgnorePattern: '^_',
                    destructuredArrayIgnorePattern: '^_',
                    varsIgnorePattern: '^_'
                }
            ],

            '@typescript-eslint/naming-convention': [
                'error',
                {
                    selector: 'typeParameter',
                    prefix: [ 'T' ],
                    format: [ 'PascalCase' ]
                }
            ],

            'react-hooks/exhaustive-deps': [
                'error'
            ],

            'react/display-name': [
                'error',
                {
                    checkContextObjects: true
                }
            ],

            'react/prop-types': [
                'off'
            ],

            'react-hooks/rules-of-hooks': [
                'error'
            ],

            // import
            'sort-imports': [
                'error',
                {
                    ignoreDeclarationSort: true
                }
            ],

            'import/no-unresolved': 'off',

            'import/newline-after-import': [
                'error',
                {
                    count: 1
                }
            ],

            'import/no-duplicates': 'off',
            'import/no-named-as-default': 'off',

            'import/no-anonymous-default-export': [
                'off'
            ],

            'import/order': [
                'error',
                {
                    'alphabetize': {
                        order: 'asc',
                        caseInsensitive: true
                    },
                    'newlines-between': 'always',
                    'groups': [
                        [
                            'builtin',
                            'external'
                        ],
                        'internal',
                        'parent',
                        [
                            'sibling',
                            'index'
                        ]
                    ],
                    'pathGroups': [
                        {
                            pattern: '@/**',
                            group: 'internal'
                        }
                    ],
                    'pathGroupsExcludedImportTypes': [
                        'builtin'
                    ]
                }
            ]
        }
    },

    {
        plugins: {
            '@stylistic': stylistic,
            perfectionist
        },

        rules: {
            '@stylistic/brace-style': [
                'error'
            ],

            '@stylistic/no-multi-spaces': [
                'error'
            ],

            '@stylistic/comma-dangle': [
                'error',
                'never'
            ],

            '@stylistic/comma-spacing': [
                'error'
            ],

            '@stylistic/semi': [
                'error',
                'always'
            ],

            '@stylistic/indent': [
                'error',
                4,
                {
                    SwitchCase: 1,
                    ignoredNodes: [
                        'PropertyDefinition[decorators]',
                        'TSUnionType',
                        'TSTypeParameterInstantiation',
                        'TSIntersectionType'
                    ]
                }
            ],

            '@stylistic/space-before-function-paren': [
                'error',
                {
                    anonymous: 'always',
                    named: 'never',
                    asyncArrow: 'always'
                }
            ],

            '@stylistic/space-infix-ops': [
                'error',
                {
                    int32Hint: false
                }
            ],

            '@stylistic/space-unary-ops': [
                'error',
                {
                    words: true,
                    nonwords: false
                }
            ],

            '@stylistic/object-curly-spacing': [
                'error',
                'always'
            ],

            '@stylistic/array-bracket-spacing': [
                'error',
                'always'
            ],

            '@stylistic/template-curly-spacing': [
                'error',
                'always'
            ],

            '@stylistic/arrow-spacing': [
                'error'
            ],

            '@stylistic/space-before-blocks': [
                'error'
            ],

            '@stylistic/keyword-spacing': [
                'error'
            ],

            '@stylistic/computed-property-spacing': [
                'error',
                'always'
            ],

            '@stylistic/quotes': [
                'error',
                'single'
            ],

            '@stylistic/jsx-quotes': [
                'error',
                'prefer-double'
            ],

            '@stylistic/quote-props': [
                'error',
                'consistent-as-needed'
            ],

            '@stylistic/key-spacing': [
                'error'
            ],

            '@stylistic/no-whitespace-before-property': [
                'error'
            ],

            '@stylistic/arrow-parens': [
                'error',
                'as-needed'
            ],

            '@stylistic/no-multiple-empty-lines': [
                'error',
                {
                    max: 1
                }
            ],

            '@stylistic/type-annotation-spacing': [
                'error'
            ],

            '@stylistic/member-delimiter-style': [
                'error',
                {
                    multiline: {
                        delimiter: 'comma',
                        requireLast: false
                    },
                    singleline: {
                        delimiter: 'comma',
                        requireLast: false
                    },
                    multilineDetection: 'brackets'
                }
            ],

            '@stylistic/jsx-self-closing-comp': [
                'error'
            ],

            '@stylistic/jsx-max-props-per-line': [
                'error',
                {
                    maximum: {
                        single: 1,
                        multi: 2
                    }
                }
            ],

            '@stylistic/jsx-curly-spacing': [
                'error',
                {
                    when: 'always',
                    children: true
                }
            ],

            '@stylistic/jsx-first-prop-new-line': [
                'error',
                'multiline'
            ],

            '@stylistic/jsx-closing-bracket-location': [
                'error',
                {
                    nonEmpty: 'line-aligned',
                    selfClosing: 'line-aligned'
                }
            ],

            '@stylistic/jsx-tag-spacing': [
                'error',
                {
                    beforeClosing: 'never'
                }
            ],

            '@stylistic/jsx-wrap-multilines': [
                'error',
                {
                    return: 'parens-new-line'
                }
            ],

            '@stylistic/jsx-curly-brace-presence': [
                'error'
            ],

            'perfectionist/sort-jsx-props': [
                'error',
                {
                    type: 'unsorted',
                    groups: [
                        'reserved',
                        [
                            'multiline-prop',
                            'unknown'
                        ],
                        'shorthand-prop',
                        'callback'
                    ],
                    customGroups: [
                        {
                            groupName: 'reserved',
                            anyOf: [
                                {
                                    elementNamePattern: '^children$'
                                },
                                {
                                    elementNamePattern: '^dangerouslySetInnerHTML$'
                                },
                                {
                                    elementNamePattern: '^key$'
                                },
                                {
                                    elementNamePattern: '^ref$'
                                }
                            ]
                        },
                        {
                            groupName: 'callback',
                            elementNamePattern: '^on'
                        }
                    ]
                }
            ]
        }
    },

    {
        files: [
            'src/**/*.{ts,tsx}',
            'tests/**/*.{ts,tsx}'
        ],

        ignores: SCENE_FILES,

        rules: noThree
    },

    {
        files: [
            'src/**/*.{ts,tsx}'
        ],

        ignores: [ ...SCENE_FILES, ...SERVER_ZOD_FILES ],

        rules: noThreeNoZod
    },

    {
        files: DOM_SCENE_FILES,
        rules: noThree
    },

    {
        files: SCENE_FILES,

        ignores: DOM_SCENE_FILES,

        rules: {
            // `args`, `position`, `intensity` — пропси three.js, а не DOM.
            'react/no-unknown-property': [
                'off'
            ]
        }
    },

    globalIgnores([
        'src/routeTree.gen.ts',
        'src/paraglide/**',
        'dist/**',
        '.netlify/**',
        '.claude/**',
        'openspec/**',
        'test-results/**',
        'playwright-report/**'
    ])
]);

export default eslintConfig;
