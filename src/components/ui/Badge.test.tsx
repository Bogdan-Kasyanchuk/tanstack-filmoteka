import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';

import Badge from './Badge';
import ImageBadge from './ImageBadge';

// Тон бейджа — у `data-tone`: його читають тести й e2e, а не класи.

test.each([ 'accent', 'neutral', 'adult' ] as const)('Badge tone %s', tone => {
    render(<Badge tone={ tone }>ERROR</Badge>);

    expect(screen.getByText('ERROR')).toHaveAttribute('data-tone', tone);
});

test.each([ 'dark', 'adult' ] as const)('ImageBadge tone %s', tone => {
    render(<ImageBadge tone={ tone }>18+</ImageBadge>);

    expect(screen.getByText('18+')).toHaveAttribute('data-tone', tone);
});
