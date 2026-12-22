import { describe, expect, test } from 'vitest';

import { breakpoints } from './breakpoints';
import {
    CARD_GRID_SIZES,
    CARD_ROW_SIZES,
    CAST_ROW_SIZES,
    EPISODE_CARD_SIZES,
    EPISODE_DIALOG_STILL_SIZES,
    EPISODE_STILL_GRID_SIZES,
    EPISODE_VIDEO_GRID_SIZES,
    HERO_POSTER_SIZES,
    PERSON_TILE_SIZES,
    PHOTO_DIALOG_SIZES,
    PHOTO_RING_SIZES,
    PHOTO_ROW_SIZES,
    RING_POSTER_SIZES,
    ROW_IMAGE_SIZES,
    SEASON_POSTER_SIZES,
    SIMILAR_POSTER_SIZES,
    VIDEO_ROW_SIZES
} from './imageSizes';
import { type ImageKind, tmdbPreloadLink, tmdbSrc, tmdbSrcSet, tmdbTextureUrl } from './tmdbImage';

// Requirement «TMDB images sized by kind» (specs/ui-kit; app-shell-design-system,
// D6; баг 8.1). Кожен тип картинки — свій набір ширин з /configuration TMDB,
// `original` не запитується ніколи.

const BASE = 'https://image.tmdb.org/t/p';
const KINDS: ImageKind[] = [ 'poster', 'backdrop', 'profile', 'logo', 'still' ];

function candidates(srcSet: string) {
    return srcSet.split(', ').map(candidate => {
        const [ url, descriptor ] = candidate.split(' ');

        return { url, descriptor };
    });
}

describe('tmdbSrcSet', () => {
    test('poster: exactly w92…w780 from the TMDB CDN', () => {
        expect(candidates(tmdbSrcSet('poster', '/a.jpg'))).toEqual([
            { url: `${ BASE }/w92/a.jpg`, descriptor: '92w' },
            { url: `${ BASE }/w154/a.jpg`, descriptor: '154w' },
            { url: `${ BASE }/w185/a.jpg`, descriptor: '185w' },
            { url: `${ BASE }/w342/a.jpg`, descriptor: '342w' },
            { url: `${ BASE }/w500/a.jpg`, descriptor: '500w' },
            { url: `${ BASE }/w780/a.jpg`, descriptor: '780w' }
        ]);
    });

    test.each(KINDS)('%s never asks for original', kind => {
        expect(tmdbSrcSet(kind, '/a.jpg')).not.toContain('original');
        expect(tmdbSrc(kind, '/a.jpg')).not.toContain('original');
    });

    test('backdrop tops out at w1280', () => {
        const last = candidates(tmdbSrcSet('backdrop', '/b.jpg')).at(-1);

        expect(last).toEqual({ url: `${ BASE }/w1280/b.jpg`, descriptor: '1280w' });
    });

    // h632 — розмір за висотою; у srcset потрібна ширина: 632 × 2/3 ≈ 421.
    test('profile: h632 is described by its 2:3 width', () => {
        expect(tmdbSrcSet('profile', '/p.jpg')).toContain(`${ BASE }/h632/p.jpg 421w`);
    });
});

describe('tmdbSrc', () => {
    test('is the middle size of the kind', () => {
        expect(tmdbSrc('poster', '/a.jpg')).toBe(`${ BASE }/w342/a.jpg`);
        expect(tmdbSrc('backdrop', '/b.jpg')).toBe(`${ BASE }/w780/b.jpg`);
        expect(tmdbSrc('profile', '/p.jpg')).toBe(`${ BASE }/w185/p.jpg`);
    });
});

// spec scene-3d «Poster colours match the page» (r3f-foundation, D6): своя
// адреса, інакше Chromium бере з кешу відповідь для `<img>` — без CORS.
describe('tmdbTextureUrl', () => {
    test('a width of the kind, apart from the <img> address', () => {
        expect(tmdbTextureUrl('poster', '/a.jpg', 342)).toBe(`${ BASE }/w342/a.jpg?texture`);
        expect(tmdbTextureUrl('backdrop', '/b.jpg', 1280)).toBe(`${ BASE }/w1280/b.jpg?texture`);
    });

    test('profile: h632 goes by its 2:3 width', () => {
        expect(tmdbTextureUrl('profile', '/p.jpg', 421)).toBe(`${ BASE }/h632/p.jpg?texture`);
    });

    test('a width outside the kind is a type error', () => {
        // @ts-expect-error -- w300 є в backdrop і still, але не в poster
        expect(() => tmdbTextureUrl('poster', '/a.jpg', 300)).toThrow();
        // @ts-expect-error -- довільного числа немає в жодному наборі
        expect(() => tmdbTextureUrl('profile', '/p.jpg', 1000)).toThrow();
    });
});

describe('tmdbPreloadLink', () => {
    test('describes a high-priority responsive image preload for head().links', () => {
        expect(tmdbPreloadLink({ kind: 'poster', path: '/a.jpg', sizes: CARD_GRID_SIZES })).toEqual({
            rel: 'preload',
            as: 'image',
            imageSrcSet: tmdbSrcSet('poster', '/a.jpg'),
            imageSizes: CARD_GRID_SIZES,
            fetchPriority: 'high'
        });
    });
});

describe('sizes', () => {
    const minWidths = (sizes: string) => [ ...sizes.matchAll(/min-width: (\d+)px/g) ].map(match => Number(match[ 1 ]));
    const known = Object.values(breakpoints) as number[];

    test.each([
        CARD_GRID_SIZES,
        CARD_ROW_SIZES,
        PERSON_TILE_SIZES,
        RING_POSTER_SIZES,
        HERO_POSTER_SIZES,
        CAST_ROW_SIZES,
        VIDEO_ROW_SIZES,
        SEASON_POSTER_SIZES,
        SIMILAR_POSTER_SIZES,
        EPISODE_CARD_SIZES,
        EPISODE_DIALOG_STILL_SIZES,
        EPISODE_STILL_GRID_SIZES,
        EPISODE_VIDEO_GRID_SIZES,
        PHOTO_ROW_SIZES,
        PHOTO_RING_SIZES,
        PHOTO_DIALOG_SIZES
    ])('%s uses only theme breakpoints', sizes => {
        expect(minWidths(sizes).length).toBeGreaterThan(0);

        for (const width of minWidths(sizes)) {
            expect(known).toContain(width);
        }
    });

    // Сітка (D11): контент до 1280, колонки від 200, проміжок 24. На 1440 —
    // 5 колонок по (1280 − 4 × 24) / 5 ≈ 237px; трохи вище md — 3 колонки
    // по ~30vw; на mobile — 3 колонки ≈ 33vw.
    test('card grid', () => {
        expect(CARD_GRID_SIZES).toBe('(min-width: 1320px) 237px, (min-width: 768px) 30vw, 33vw');
    });

    // Сторінка деталей (page-movie-tv-details, D9–D11): постер hero, ряди
    // Cast (8 на 1280, gap 16) і відео (4, gap 24), постер сезону.
    test('details page', () => {
        expect(HERO_POSTER_SIZES).toBe('(min-width: 768px) 350px, 136px');
        expect(CAST_ROW_SIZES).toBe('(min-width: 1320px) 146px, (min-width: 768px) 12vw, 128px');
        expect(VIDEO_ROW_SIZES).toBe('(min-width: 1320px) 302px, (min-width: 768px) 24vw, 270px');
        expect(SEASON_POSTER_SIZES).toBe('(min-width: 768px) 95px, 80px');
        expect(SIMILAR_POSTER_SIZES).toBe('(min-width: 768px) 80px, 60px');
    });

    // Сторінка сезону (page-season-episode-modal, D10): картка епізоду (4 / 3 / 2
    // колонки), кадр модалки (320 / 150), кадри (4 по 178 / 2) і відео (2 по 372 / 1) таба Media.
    test('season page', () => {
        expect(EPISODE_CARD_SIZES).toBe('(min-width: 1320px) 302px, (min-width: 1024px) 23vw, (min-width: 768px) 31vw, 50vw');
        expect(EPISODE_DIALOG_STILL_SIZES).toBe('(min-width: 768px) 320px, 150px');
        expect(EPISODE_STILL_GRID_SIZES).toBe('(min-width: 768px) 178px, 50vw');
        expect(EPISODE_VIDEO_GRID_SIZES).toBe('(min-width: 768px) 372px, 100vw');
    });
    // Сторінка людини (page-person, D4–D6): ряд фото (8 / 6 / 5 / 3 колонки),
    // фото кільця (160 / 124), фото модалки й постер рядка фільмографії.
    test('person page', () => {
        expect(PHOTO_ROW_SIZES).toBe('(min-width: 1320px) 150px, (min-width: 1024px) 16vw, (min-width: 768px) 19vw, 31vw');
        expect(PHOTO_RING_SIZES).toBe('(min-width: 768px) 160px, 124px');
        expect(PHOTO_DIALOG_SIZES).toBe('(min-width: 768px) 421px, calc(100vw - 40px)');
        expect(ROW_IMAGE_SIZES).toBe('44px');
    });
});
