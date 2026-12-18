import { useHydrated } from '@tanstack/react-router';
import { useId, useState } from 'react';

import { useHeroCarousel } from '@/components/home/useHeroCarousel';
import { CONTAINER } from '@/components/ui/classes';
import SectionTitle from '@/components/ui/SectionTitle';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';
import type { Photo } from '@/tmdb/schemas/details';

import { type RowFrom, galleryRowFrom } from './galleryRowFrom';
import PhotoDialog from './PhotoDialog';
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
//
// Поточне фото — одна позиція каруселі на ряд, кільце й модалку
// (gallery-viewer-and-crew, D1). Відкрити фото — зсунути карусель на нього; поки
// модалка гортає, кільце крокує під нею й після закриття вже стоїть де треба.
// Модалка — сусід ряду й кільця: один з них завжди схований, і в ньому вона
// зникла б, коли вікно змінить ширину.
//
// Фокус після закриття: у ряду його повертає сам `<dialog>`; у кільці — кнопка
// центрального фото явно, бо відкрити могли кліком по боковому.
export default function PhotoGallery(props: Props) {
    const titleId = useId();
    const hydrated = useHydrated();
    const total = props.photos.length;
    const carousel = useHeroCarousel({ total, canAutoplay: false });
    const [ openedFrom, setOpenedFrom ] = useState<'row' | 'ring' | null>(null);
    const ringButtonId = useId();
    const from = galleryRowFrom(total);

    // Одне фото вже є в hero.
    if (total < 2) {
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
                    onOpen={ index => {
                        carousel.move(index - carousel.index);
                        setOpenedFrom('row');
                    } }
                />
            ) : null }
            { from === 'base' ? null : (
                <>
                    <PhotoRing
                        photos={ props.photos }
                        name={ props.name }
                        carousel={ carousel }
                        buttonId={ ringButtonId }
                        className={ visibility?.ring }
                        onOpen={ position => {
                            carousel.move(position - carousel.position);
                            setOpenedFrom('ring');
                        } }
                    />
                    <noscript>
                        <PhotoRow
                            photos={ props.photos }
                            name={ props.name }
                        />
                    </noscript>
                </>
            ) }
            { hydrated ? (
                <PhotoDialog
                    photos={ props.photos }
                    name={ props.name }
                    index={ carousel.index }
                    open={ openedFrom !== null }
                    onStep={ carousel.move }
                    onClose={ () => {
                        setOpenedFrom(null);

                        if (openedFrom === 'ring') {
                            document.getElementById(ringButtonId)?.focus({ preventScroll: true });
                        }
                    } }
                />
            ) : null }
        </section>
    );
}
