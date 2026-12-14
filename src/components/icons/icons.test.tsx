import { render } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import * as icons from '.';

// Смоук іконок (D8): кожна — inline SVG, прихований від допоміжних
// технологій, з розміром з пропса.
describe.each(Object.entries(icons))('%s', (_name, Icon) => {
    test('renders a hidden svg', () => {
        const { container } = render(<Icon />);
        const svg = container.querySelector('svg');

        expect(svg).toHaveAttribute('aria-hidden', 'true');
    });

    test('takes its size from props', () => {
        const { container } = render(<Icon size={ 40 } />);
        const svg = container.querySelector('svg');

        expect(svg).toHaveAttribute('width', '40');
        expect(svg).toHaveAttribute('height', '40');
    });
});
