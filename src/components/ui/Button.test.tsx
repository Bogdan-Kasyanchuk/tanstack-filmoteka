import { screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { Retry } from '@/components/icons';

import { renderAtUrl } from '../../../tests/unit/router';

import Button from './Button';
import ButtonLink from './ButtonLink';
import IconButton from './IconButton';
import IconLink from './IconLink';

// Requirement Buttons and badges (specs/ui-kit; app-shell-design-system, D8).

describe('Button', () => {
    test('is a <button> that can be activated', async () => {
        await renderAtUrl(<Button>Try again</Button>, '/');

        const button = screen.getByRole('button', { name: 'Try again' });

        expect(button).toHaveAttribute('type', 'button');
        expect(button).toBeEnabled();
        expect(button).not.toHaveAttribute('aria-busy');
    });

    // Ширину jsdom не рахує: її тримає текст, що лишається на місці, а
    // спінер стає замість іконки (e2e візуальної звірки — 10.1).
    test('while loading it is disabled, busy and keeps its text', async () => {
        await renderAtUrl(<Button
            icon={ <Retry /> }
            loading
        >Try again</Button>, '/');

        const button = screen.getByRole('button', { name: 'Try again' });

        expect(button).toBeDisabled();
        expect(button).toHaveAttribute('aria-busy', 'true');
        expect(button).toHaveTextContent(/^Try again$/);
    });

    test('a disabled button cannot be activated', async () => {
        await renderAtUrl(<Button disabled>Try again</Button>, '/');

        expect(screen.getByRole('button', { name: 'Try again' })).toBeDisabled();
    });
});

describe('ButtonLink', () => {
    test('is a link in the current language, not a button', async () => {
        await renderAtUrl(<ButtonLink to="/">Назад на головну сторінку</ButtonLink>, '/uk');

        expect(screen.queryByRole('button')).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Назад на головну сторінку' })).toHaveAttribute('href', '/uk');
    });
});

describe('icon buttons', () => {
    test('IconButton is named by its label', async () => {
        await renderAtUrl(<IconButton label="Next"><Retry /></IconButton>, '/');

        expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    });

    test('IconLink is a named link in the current language', async () => {
        await renderAtUrl(<IconLink
            to="/search"
            label="Пошук"
        ><Retry /></IconLink>, '/uk');

        expect(screen.getByRole('link', { name: 'Пошук' })).toHaveAttribute('href', '/uk/search');
    });
});
