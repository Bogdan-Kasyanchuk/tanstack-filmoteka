import { fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import { loadPerson } from '@/tmdb/person.server';
import type { Photo } from '@/tmdb/schemas/details';

import { stubDialog, unstubDialog } from '../../../tests/unit/dialog';
import { renderAtUrl } from '../../../tests/unit/router';

import PhotoDialog from './PhotoDialog';

// spec person-page «Photo viewer»; gallery-viewer-and-crew, D2.

vi.mock('@/tmdb/cache.server', () => ({ cacheFor: vi.fn() }));

let photos: Photo[];

beforeAll(async () => {
    ({ photos } = await loadPerson({ id: 17288, locale: 'en' }));
});

beforeEach(() => {
    stubDialog();
});

afterEach(() => {
    unstubDialog();
});

function Viewer(props: { initial: number, open?: boolean, photos?: Photo[] }) {
    const [ index, setIndex ] = useState(props.initial);

    return (
        <PhotoDialog
            photos={ props.photos ?? photos }
            name="Michael Fassbender"
            index={ index }
            open={ props.open ?? true }
            onStep={ delta => {
                setIndex(value => value + delta);
            } }
            onClose={ vi.fn() }
        />
    );
}

const dialog = (number: number) => screen.getByRole('dialog', { name: `Michael Fassbender, photo ${ number }` });
const badges = () => [ ...document.querySelectorAll('[data-tone]') ].map(badge => badge.textContent);

describe('PhotoDialog', () => {
    test('closed — no photo in it', async () => {
        await renderAtUrl(<Viewer
            initial={ 2 }
            open={ false }
        />, '/people/17288');

        expect(screen.queryByRole('dialog')).toBeNull();
        expect(document.querySelector('img')).toBeNull();
    });

    test('the third of 21: counter, name, and no original size', async () => {
        await renderAtUrl(<Viewer initial={ 2 } />, '/people/17288');

        const image = dialog(3).querySelector('img')!;

        expect(dialog(3)).toHaveTextContent('3 / 21');
        expect(image.getAttribute('src')).toContain(photos[ 2 ]!.path);
        expect(image.getAttribute('srcset')).toContain('/h632/');
        expect(`${ image.getAttribute('src') } ${ image.getAttribute('srcset') }`).not.toContain('original');
    });

    test('a step shows the next photo in a new image and announces it', async () => {
        await renderAtUrl(<Viewer initial={ 1 } />, '/people/17288');

        const before = document.querySelector('img');

        fireEvent.click(screen.getByRole('button', { name: 'Next photo' }));

        expect(dialog(3)).toHaveTextContent('3 / 21');
        expect(document.querySelector('img')).not.toBe(before);
        expect(document.querySelector('[aria-live="polite"]')).toHaveTextContent('Photo 3 of 21');
    });

    test('the score and the votes under the photo', async () => {
        await renderAtUrl(<Viewer
            initial={ 0 }
            photos={ [ { ...photos[ 0 ]!, score: 5.4, voteCount: 12 } ] }
        />, '/people/17288');

        expect(badges()).toEqual([ 'Rating 5.4', '12 votes' ]);
    });

    test('no votes — no badges and no «0»', async () => {
        await renderAtUrl(<Viewer
            initial={ 0 }
            photos={ [ { ...photos[ 0 ]!, score: null, voteCount: 0 } ] }
        />, '/people/17288');

        expect(badges()).toEqual([]);
        expect(dialog(1)).not.toHaveTextContent('votes');
    });

    test('the arrows are disabled at the edges, not looped', async () => {
        await renderAtUrl(<Viewer initial={ 19 } />, '/people/17288');

        expect(screen.getByRole('button', { name: 'Next photo' })).toBeEnabled();

        fireEvent.click(screen.getByRole('button', { name: 'Next photo' }));

        expect(dialog(21)).toHaveTextContent('21 / 21');
        expect(screen.getByRole('button', { name: 'Next photo' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Previous photo' })).toBeEnabled();
    });

    test('in Ukrainian', async () => {
        await renderAtUrl(<Viewer initial={ 2 } />, '/uk/people/17288');

        expect(screen.getByRole('dialog', { name: 'Michael Fassbender, фото 3' })).toBeInTheDocument();
    });
});
