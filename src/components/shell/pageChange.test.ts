import { describe, expect, test } from 'vitest';

import { pageChangeResponse } from './pageChange';

// Таблиця polish-a11y-perf, D4: подія роутера й стан документа → фокус і оголошення.

const SAME = { from: '/movies', to: '/movies', titleChanged: false, dialogOpen: false, announcesItself: false };
const NOTHING = { focusTop: false, announce: false };

describe('pageChangeResponse', () => {
    test('another path: focus the top and announce the title', () => {
        expect(pageChangeResponse({ ...SAME, to: '/movies/550', titleChanged: true })).toEqual({ focusTop: true, announce: true });
    });

    test('another path with the same title is still another page', () => {
        expect(pageChangeResponse({ ...SAME, to: '/movies/550' })).toEqual({ focusTop: true, announce: true });
    });

    test('another path whose page announces its results itself: still a new page', () => {
        expect(pageChangeResponse({ ...SAME, to: '/search', titleChanged: true, announcesItself: true })).toEqual({ focusTop: true, announce: true });
    });

    test('another path with an open dialog: the focus is already in it', () => {
        expect(pageChangeResponse({ ...SAME, to: '/tv-shows/1396/season/1', titleChanged: true, dialogOpen: true })).toEqual(NOTHING);
    });

    test('same path, another title: announce, keep the focus', () => {
        expect(pageChangeResponse({ ...SAME, titleChanged: true })).toEqual({ focusTop: false, announce: true });
    });

    test('same path with an open dialog', () => {
        expect(pageChangeResponse({ ...SAME, titleChanged: true, dialogOpen: true })).toEqual(NOTHING);
    });

    test('same path, the page announces its results itself', () => {
        expect(pageChangeResponse({ ...SAME, titleChanged: true, announcesItself: true })).toEqual(NOTHING);
    });

    test('first load', () => {
        expect(pageChangeResponse({ ...SAME, from: undefined, titleChanged: true })).toEqual(NOTHING);
    });

    test('an anchor on the same page', () => {
        expect(pageChangeResponse(SAME)).toEqual(NOTHING);
    });
});
