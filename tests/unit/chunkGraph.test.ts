import { describe, expect, test } from 'vitest';

import { chunkGraph, entryChunk, sceneChunks, sharedChunks } from './chunkGraph';

// Вхід → react, сторінка (ліниво), сцена 404 (ліниво). Сторінка → картка,
// react і своя сцена (ліниво). Обидві сцени → three, а карта ще й картка.
const GRAPH = chunkGraph({
    'index-a1.js': 'import{a as t}from"./react-b2.js";import"./side-c3.js";const l=()=>import("./page-d4.js"),r=()=>import(`./LostReelScene-e5.js`);',
    'react-b2.js': 'import"./index-a1.js";export{t as a};',
    'side-c3.js': 'export*from"./deep-d9.js";',
    'deep-d9.js': '',
    'page-d4.js': 'import{a}from"./react-b2.js";import{c}from\'./card-f6.js\';const s=()=>import("./CareerMapScene-g7.js");',
    'card-f6.js': 'import"./react-b2.js";',
    'LostReelScene-e5.js': 'import{m}from"./three-h8.js";import"./react-b2.js";',
    'CareerMapScene-g7.js': 'import{m}from"./three-h8.js";import"./card-f6.js";',
    'three-h8.js': 'const text="nothing from here";'
});

const ENTRY = 'index-a1.js';

describe('chunkGraph', () => {
    test('static and dynamic imports, any quotes', () => {
        expect(GRAPH.get('index-a1.js')).toEqual({
            imports: [ 'react-b2.js', 'side-c3.js' ],
            lazy: [ 'page-d4.js', 'LostReelScene-e5.js' ]
        });
        expect(GRAPH.get('page-d4.js')).toEqual({ imports: [ 'react-b2.js', 'card-f6.js' ], lazy: [ 'CareerMapScene-g7.js' ] });
        expect(GRAPH.get('three-h8.js')).toEqual({ imports: [], lazy: [] });
    });

    test('the entry is the script of the Start manifest', () => {
        expect(entryChunk('preloads: ["/assets/x-1.js"], scripts: [{ attrs: { type: "module", src: "/assets/index-a1.js" } }]')).toBe(ENTRY);
        expect(() => entryChunk('')).toThrow('No entry script');
    });

    test('shared code: everything the entry imports statically', () => {
        expect(sharedChunks(GRAPH, ENTRY)).toEqual([ 'index-a1.js', 'react-b2.js', 'side-c3.js', 'deep-d9.js' ]);
    });

    test('scene code: without the shared code and the code of its page', () => {
        expect(sceneChunks(GRAPH, ENTRY, 'CareerMapScene')).toEqual([ 'CareerMapScene-g7.js', 'three-h8.js' ]);
        expect(sceneChunks(GRAPH, ENTRY, 'LostReelScene')).toEqual([ 'LostReelScene-e5.js', 'three-h8.js' ]);
        expect(() => sceneChunks(GRAPH, ENTRY, 'NoScene')).toThrow('NoScene');
    });
});
