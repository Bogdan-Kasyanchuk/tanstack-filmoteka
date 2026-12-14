import { screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { renderAtUrl } from '../../tests/unit/router';

import LocaleSwitcher from './LocaleSwitcher';

// Requirement Language switcher (specs/i18n; i18n-routing, D4; баг 9.1).
// Перемикач — посилання на ту саму сторінку цільовою мовою: видимий текст —
// код цільової мови, доступне ім'я починається з нього (WCAG 2.5.3).

describe('LocaleSwitcher', () => {
    test('on an English page it links to the Ukrainian one, keeping search params', async () => {
        await renderAtUrl(<LocaleSwitcher />, '/?page=2');

        const link = screen.getByRole('link', { name: 'UK — Українська' });

        expect(link).toHaveTextContent(/^UK$/);
        expect(link).toHaveAttribute('href', '/uk?page=2');
        expect(link).toHaveAttribute('hreflang', 'uk');
        expect(link).toHaveAttribute('lang', 'uk');
    });

    test('on a Ukrainian page it links back to English, named in English', async () => {
        await renderAtUrl(<LocaleSwitcher />, '/uk?page=2');

        const link = screen.getByRole('link', { name: 'EN — English' });

        expect(link).toHaveTextContent(/^EN$/);
        expect(link).toHaveAttribute('href', '/?page=2');
        expect(link).toHaveAttribute('hreflang', 'en');
        expect(link).toHaveAttribute('lang', 'en');
    });

    test('the Ukrainian home page links to the English home page', async () => {
        await renderAtUrl(<LocaleSwitcher />, '/uk');

        expect(screen.getByRole('link', { name: 'EN — English' })).toHaveAttribute('href', '/');
    });

    test('a nested page keeps its path', async () => {
        await renderAtUrl(<LocaleSwitcher />, '/movies?type=popular&page=3');

        expect(screen.getByRole('link', { name: 'UK — Українська' })).toHaveAttribute('href', '/uk/movies?type=popular&page=3');
    });

    // Фрагмент сервер не бачить (браузер його не надсилає), тож у SSR його в
    // href немає. Брати його в браузері — hydration mismatch атрибута.
    test('the #fragment is not carried over', async () => {
        await renderAtUrl(<LocaleSwitcher />, '/movies?page=2#cast');

        expect(screen.getByRole('link', { name: 'UK — Українська' })).toHaveAttribute('href', '/uk/movies?page=2');
    });
});
