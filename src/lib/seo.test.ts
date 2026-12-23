import { describe, expect, test } from 'vitest';

import { seo } from './seo';

const appUrl = 'https://filmoteka.test';

type Meta = ReturnType<typeof seo>[ number ];

function titleOf(meta: Meta[]) {
    return meta.find(tag => 'title' in tag)?.title;
}

function tagOf(meta: Meta[], key: string) {
    return meta.find(tag => tag.name === key || tag.property === key);
}

function contentOf(meta: Meta[], key: string) {
    return tagOf(meta, key)?.content;
}

describe('seo', () => {
    test('page without its own title is just "Filmoteka"', () => {
        const meta = seo({ appUrl });

        expect(titleOf(meta)).toBe('Filmoteka');
        expect(contentOf(meta, 'og:title')).toBe('Filmoteka');
    });

    test('page title goes before the brand', () => {
        const meta = seo({ appUrl, title: 'Movies' });

        expect(titleOf(meta)).toBe('Movies | Filmoteka');
        expect(contentOf(meta, 'og:title')).toBe('Movies | Filmoteka');
    });

    // document-shell «Title template»: назва сайту — мовою сторінки, лого — ні.
    test('Ukrainian site name in the title, og:title and og:site_name', () => {
        const meta = seo({ title: 'Фільми', locale: 'uk' });

        expect(titleOf(meta)).toBe('Фільми | Фільмотека');
        expect(contentOf(meta, 'og:title')).toBe('Фільми | Фільмотека');
        expect(contentOf(meta, 'twitter:title')).toBe('Фільми | Фільмотека');
        expect(contentOf(meta, 'og:site_name')).toBe('Фільмотека');
    });

    test('Ukrainian page without its own title is just "Фільмотека"', () => {
        expect(titleOf(seo({ locale: 'uk' }))).toBe('Фільмотека');
    });

    test('English site name stays "Filmoteka"', () => {
        const meta = seo({ title: 'Movies', locale: 'en' });

        expect(titleOf(meta)).toBe('Movies | Filmoteka');
        expect(contentOf(meta, 'og:site_name')).toBe('Filmoteka');
    });

    test('og:type is website', () => {
        expect(contentOf(seo({ appUrl }), 'og:type')).toBe('website');
    });

    test('default og:image is the absolute /og.jpg on the app origin', () => {
        expect(contentOf(seo({ appUrl }), 'og:image')).toBe('https://filmoteka.test/og.jpg');
    });

    test('custom image path is made absolute too', () => {
        expect(contentOf(seo({ appUrl, image: '/posters/x.jpg' }), 'og:image')).toBe('https://filmoteka.test/posters/x.jpg');
    });

    test('absolute image is kept as is', () => {
        expect(contentOf(seo({ appUrl, image: 'https://image.tmdb.org/t/p/w780/x.jpg' }), 'og:image')).toBe('https://image.tmdb.org/t/p/w780/x.jpg');
    });

    test('absolute image needs no appUrl', () => {
        expect(contentOf(seo({ image: 'https://image.tmdb.org/t/p/w780/x.jpg' }), 'og:image')).toBe('https://image.tmdb.org/t/p/w780/x.jpg');
    });

    test('without appUrl and image there is no og:image, so the root one stays', () => {
        const meta = seo({ title: 'Movies' });

        // Сам тег, а не лише content: порожній og:image дочірнього роуту витіснив би кореневий.
        expect(tagOf(meta, 'og:image')).toBeUndefined();
        expect(tagOf(meta, 'twitter:image')).toBeUndefined();
        expect(titleOf(meta)).toBe('Movies | Filmoteka');
    });

    test('relative image without appUrl cannot be made absolute, so there is no og:image', () => {
        expect(tagOf(seo({ image: '/posters/x.jpg' }), 'og:image')).toBeUndefined();
    });

    test('trailing slash in appUrl does not double the slash', () => {
        expect(contentOf(seo({ appUrl: `${ appUrl }/` }), 'og:image')).toBe('https://filmoteka.test/og.jpg');
    });

    test('twitter card is a large image', () => {
        expect(contentOf(seo({ appUrl }), 'twitter:card')).toBe('summary_large_image');
    });

    test('description goes to both description and og:description', () => {
        const meta = seo({ appUrl, description: 'Catalog of films' });

        expect(contentOf(meta, 'description')).toBe('Catalog of films');
        expect(contentOf(meta, 'og:description')).toBe('Catalog of films');
    });

    test('no description tags without a description', () => {
        const meta = seo({ appUrl });

        expect(tagOf(meta, 'description')).toBeUndefined();
        expect(tagOf(meta, 'og:description')).toBeUndefined();
    });

    test('og:url is the absolute public address, with the language prefix and search', () => {
        expect(contentOf(seo({ appUrl, url: '/uk?page=2' }), 'og:url')).toBe('https://filmoteka.test/uk?page=2');
    });

    test('og:url of the English home page keeps the root slash', () => {
        expect(contentOf(seo({ appUrl, url: '/' }), 'og:url')).toBe('https://filmoteka.test/');
    });

    test('no og:url without a url, so a child route does not add a second one', () => {
        expect(tagOf(seo({ appUrl }), 'og:url')).toBeUndefined();
    });

    test('no og:url without appUrl: a relative address is useless in a preview', () => {
        expect(tagOf(seo({ url: '/uk' }), 'og:url')).toBeUndefined();
    });

    test('og:locale follows the page language', () => {
        expect(contentOf(seo({ appUrl, locale: 'en' }), 'og:locale')).toBe('en_US');
        expect(contentOf(seo({ appUrl, locale: 'uk' }), 'og:locale')).toBe('uk_UA');
    });

    test('no og:locale without a locale', () => {
        expect(tagOf(seo({ appUrl }), 'og:locale')).toBeUndefined();
    });
});
