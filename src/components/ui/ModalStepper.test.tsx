import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, test } from 'vitest';

import ModalStepper from './ModalStepper';

// gallery-viewer-and-crew, D3: стрілки й лічильник у шапці модалок відео й фото.

function Stepper(props: { initial: number, total: number }) {
    const [ index, setIndex ] = useState(props.initial);

    return (
        <ModalStepper
            index={ index }
            total={ props.total }
            previousLabel="Previous photo"
            nextLabel="Next photo"
            onStep={ delta => {
                setIndex(value => value + delta);
            } }
        />
    );
}

const previous = () => screen.getByRole('button', { name: 'Previous photo' });
const next = () => screen.getByRole('button', { name: 'Next photo' });

describe('ModalStepper', () => {
    test('the counter and both arrows in the middle', () => {
        const { container } = render(<Stepper
            initial={ 1 }
            total={ 3 }
        />);

        expect(container).toHaveTextContent('2 / 3');
        expect(previous()).toBeEnabled();
        expect(next()).toBeEnabled();

        fireEvent.click(next());
        expect(container).toHaveTextContent('3 / 3');

        fireEvent.click(previous());
        expect(container).toHaveTextContent('2 / 3');
    });

    test('the arrows are disabled at the edges', () => {
        render(<Stepper
            initial={ 0 }
            total={ 1 }
        />);

        expect(previous()).toBeDisabled();
        expect(next()).toBeDisabled();
    });

    test('an arrow that became disabled hands the focus to the opposite one', () => {
        render(<Stepper
            initial={ 1 }
            total={ 3 }
        />);

        next().focus();
        fireEvent.click(next());

        expect(next()).toBeDisabled();
        expect(previous()).toHaveFocus();

        fireEvent.click(previous());
        expect(previous()).toHaveFocus();

        fireEvent.click(previous());
        expect(previous()).toBeDisabled();
        expect(next()).toHaveFocus();
    });

    test('opening does not move the focus', () => {
        render(<Stepper
            initial={ 2 }
            total={ 3 }
        />);

        expect(document.body).toHaveFocus();
    });
});
