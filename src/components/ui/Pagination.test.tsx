import { screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { renderAtUrl } from '../../../tests/unit/router';

import Pagination from './Pagination';

// Requirement Pagination (specs/ui-kit; app-shell-design-system, D9; баг 1.2).
//
// Контракт розмітки, на який спирається тест:
// - `<nav>` з доступним ім'ям «Pagination» / «Пагінація»;
// - у ньому два списки (`<ul>`): спершу desktop-набір (7 слотів), потім
//   mobile-набір (5 слотів). У DOM обидва — перемикає CSS, а jsdom CSS не
//   застосовує, тож тест розрізняє набори за порядком;
// - стрілки «Previous page» / «Next page» — поза списками, по одній.
//
// Адреса в тесті і `page` у пропсах збігаються, як на справжній сторінці:
// роут бере `page` з search params і передає його сюди.

async function renderPagination(url: string, page: number, totalPages: number) {
    return renderAtUrl(
        <Pagination
            page={ page }
            totalPages={ totalPages }
        />,
        url
    );
}

function navigation(name = 'Pagination') {
    return screen.getByRole('navigation', { name });
}

// Обидва набори: [desktop, mobile].
function sets(name?: string) {
    const lists = within(navigation(name)).getAllByRole('list');

    expect(lists).toHaveLength(2);

    return lists as [ HTMLElement, HTMLElement ];
}

// «1 2 3 4 5 … 65» — текст пунктів списку, і прихованих теж.
function numbers(list: HTMLElement) {
    return within(list)
        .getAllByRole('listitem', { hidden: true })
        .map(item => item.textContent.trim())
        .join(' ');
}

describe('Pagination', () => {
    describe('page 1 of 65 at /movies?type=popular', () => {
        const render = () => renderPagination('/movies?type=popular', 1, 65);

        test('is a navigation named «Pagination»', async () => {
            await render();

            expect(navigation()).toBeInTheDocument();
        });

        test('desktop shows «1 2 3 4 5 … 65», mobile «1 2 3 … 65»', async () => {
            await render();

            const [ desktop, mobile ] = sets();

            expect(numbers(desktop)).toBe('1 2 3 4 5 … 65');
            expect(numbers(mobile)).toBe('1 2 3 … 65');
        });

        test('page 1 is current in both sets, other numbers are not', async () => {
            await render();

            for (const list of sets()) {
                expect(within(list).getByRole('link', { name: '1' })).toHaveAttribute('aria-current', 'page');
                expect(within(list).getByRole('link', { name: '2' })).not.toHaveAttribute('aria-current');
            }
        });

        test('page 1 is the address without `page`, other pages keep `type`', async () => {
            await render();

            const [ desktop ] = sets();

            expect(within(desktop).getByRole('link', { name: '1' })).toHaveAttribute('href', '/movies?type=popular');
            expect(within(desktop).getByRole('link', { name: '65' })).toHaveAttribute('href', '/movies?type=popular&page=65');
        });

        test('«Previous page» is inactive: not a link', async () => {
            await render();

            expect(within(navigation()).queryByRole('link', { name: 'Previous page' })).not.toBeInTheDocument();
        });

        test('«Next page» leads to page 2', async () => {
            await render();

            expect(within(navigation()).getByRole('link', { name: 'Next page' })).toHaveAttribute('href', '/movies?type=popular&page=2');
        });

        test('«…» is hidden from assistive technologies and is not a link', async () => {
            await render();

            for (const list of sets()) {
                const ellipses = within(list)
                    .getAllByRole('listitem', { hidden: true })
                    .filter(item => item.textContent.trim() === '…');

                expect(ellipses).toHaveLength(1);

                const [ ellipsis ] = ellipses as [ HTMLElement ];

                expect(ellipsis).toHaveAttribute('aria-hidden', 'true');
                expect(within(ellipsis).queryByRole('link', { hidden: true })).not.toBeInTheDocument();
            }
        });
    });

    test('page 30 of 65: desktop «1 … 29 30 31 … 65», mobile «1 … 30 … 65», 30 is current', async () => {
        await renderPagination('/movies?type=popular&page=30', 30, 65);

        const [ desktop, mobile ] = sets();

        expect(numbers(desktop)).toBe('1 … 29 30 31 … 65');
        expect(numbers(mobile)).toBe('1 … 30 … 65');
        expect(within(desktop).getByRole('link', { name: '30' })).toHaveAttribute('aria-current', 'page');

        // Посилання «1» — адреса без `page`, і її search ({ type }) — частина
        // поточного ({ type, page: 30 }). Порівняння за замовчуванням часткове.
        for (const list of [ desktop, mobile ]) {
            expect(within(list).getByRole('link', { name: '1' })).not.toHaveAttribute('aria-current');
        }

        expect(within(navigation()).getByRole('link', { name: 'Previous page' })).toHaveAttribute('href', '/movies?type=popular&page=29');
        expect(within(navigation()).getByRole('link', { name: 'Next page' })).toHaveAttribute('href', '/movies?type=popular&page=31');
    });

    test('page 65 of 65: desktop «1 … 61 62 63 64 65», «Next page» is not a link', async () => {
        await renderPagination('/movies?type=popular&page=65', 65, 65);

        const [ desktop ] = sets();

        expect(numbers(desktop)).toBe('1 … 61 62 63 64 65');
        expect(within(navigation()).queryByRole('link', { name: 'Next page' })).not.toBeInTheDocument();
        expect(within(navigation()).getByRole('link', { name: 'Previous page' })).toHaveAttribute('href', '/movies?type=popular&page=64');
    });

    test('in Ukrainian: named «Пагінація», the prefix stays, page 1 has no `page`', async () => {
        await renderPagination('/uk/movies?type=popular&page=3', 3, 65);

        const [ desktop ] = sets('Пагінація');
        const nav = navigation('Пагінація');

        expect(within(desktop).getByRole('link', { name: '1' })).toHaveAttribute('href', '/uk/movies?type=popular');
        expect(within(desktop).getByRole('link', { name: '3' })).toHaveAttribute('aria-current', 'page');
        expect(within(desktop).getByRole('link', { name: '1' })).not.toHaveAttribute('aria-current');
        expect(within(nav).getByRole('link', { name: 'Попередня сторінка' })).toHaveAttribute('href', '/uk/movies?type=popular&page=2');
        expect(within(nav).getByRole('link', { name: 'Наступна сторінка' })).toHaveAttribute('href', '/uk/movies?type=popular&page=4');
    });

    test('a single page renders nothing', async () => {
        await renderPagination('/movies?type=popular', 1, 1);

        expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
    });
});
