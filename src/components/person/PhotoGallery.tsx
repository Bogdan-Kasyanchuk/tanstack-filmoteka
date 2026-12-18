import { useId } from 'react';

import { CONTAINER } from '@/components/ui/classes';
import SectionTitle from '@/components/ui/SectionTitle';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';
import type { Photo } from '@/tmdb/schemas/details';

import { type RowFrom, galleryRowFrom } from './galleryRowFrom';
import PhotoRing from './PhotoRing';
import PhotoRow from './PhotoRow';

type Props = {
    photos: readonly Photo[],
    name: string
};

// Ряд — від брейкпоінта, де вміщуються всі фото, кільце — нижче за нього.
// Повними рядками: Tailwind бачить лише класи, що є в коді.
const VISIBILITY: Record<Exclude<RowFrom, 'base'>, { row: string, ring: string }> = {
    md: { row: cn([ 'hidden', 'md:grid' ]), ring: 'md:hidden' },
    lg: { row: cn([ 'hidden', 'lg:grid' ]), ring: 'lg:hidden' },
    xl: { row: cn([ 'hidden', 'xl:grid' ]), ring: 'xl:hidden' }
};

// Photo gallery (spec «Photo gallery»; page-person, D5, D6): ряд, якщо фото
// вміщуються в нього на цій ширині, інакше кільце.
//
// Ширини сервер не знає, тож для 4–8 фото в HTML обидва вигляди, а зайвий
// ховає `display: none`: нічого не стрибає після гідратації, а картинки
// прихованого (`lazy`) не вантажаться. Без JS замість кільця — сітка всіх фото
// з `<noscript>`; кільце й парний йому ряд ховає `NO_SCRIPT_CSS` (`__root.tsx`).
export default function PhotoGallery(props: Props) {
    const titleId = useId();
    const from = galleryRowFrom(props.photos.length);

    // Одне фото вже є в hero.
    if (props.photos.length < 2) {
        return null;
    }

    const visibility = from && from !== 'base' ? VISIBILITY[ from ] : null;

    return (
        <section
            aria-labelledby={ titleId }
            className={ CONTAINER }
        >
            <SectionTitle
                id={ titleId }
                className="mb-5"
            >
                { m.section_photo_gallery() }
            </SectionTitle>
            { from ? (
                <PhotoRow
                    photos={ props.photos }
                    name={ props.name }
                    paired={ visibility !== null }
                    className={ visibility?.row }
                />
            ) : null }
            { from === 'base' ? null : (
                <>
                    <PhotoRing
                        photos={ props.photos }
                        className={ visibility?.ring }
                    />
                    <noscript>
                        <PhotoRow
                            photos={ props.photos }
                            name={ props.name }
                        />
                    </noscript>
                </>
            ) }
        </section>
    );
}
