// Перевірка інфраструктури (задача 4.1): jsdom + RTL + jest-dom + компілятор.
// Прибрати, коли з'явиться перший справжній тест компонента (зміна 4).
import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

function Hello() {
    return <h1>Привіт</h1>;
}

test('RTL renders a component in jsdom', () => {
    render(<Hello />);

    expect(screen.getByRole('heading', { name: 'Привіт' })).toBeInTheDocument();
});
