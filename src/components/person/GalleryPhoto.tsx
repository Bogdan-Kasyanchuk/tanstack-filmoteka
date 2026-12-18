import { useHydrated } from '@tanstack/react-router';

import { Star } from '@/components/icons';
import ImageBadge from '@/components/ui/ImageBadge';
import TmdbImage from '@/components/ui/TmdbImage';
import { formatScore } from '@/lib/format';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { Photo } from '@/tmdb/schemas/details';

type Props = {
    photo: Photo,
    alt: string,
    sizes: string,
    // Відкрити фото в модалці. Є — після гідратації фото стає кнопкою.
    onOpen?: () => void
};

// Фото галереї — і в ряду, і в кільці (spec «Photo gallery»; page-person, D5;
// дошка PersonGallery): 2:3, р12, рамка .12. На hover — збільшення, рамка лампи
// й знизу рейтинг фото та голоси. `hover:` Tailwind v4 діє лише на пристроях
// з курсором. Фото без голосів (`score` — `null`) бейджів не має.
//
// Кнопка (`onOpen`) — шар поверх фото, а не обгортка (gallery-viewer-and-crew,
// D4): заміна `<div>` на `<button>` після гідратації перемонтувала б картинку.
// Фото тоді називає кнопка, тож `alt` порожній. Обводка фокуса — всередину:
// кадр обрізає все за краєм. У кільці `onOpen` немає: там клік приймає слот, а
// кнопка одна на все кільце (`PhotoRing`).
export default function GalleryPhoto(props: Props) {
    const hydrated = useHydrated();
    const onOpen = hydrated ? props.onOpen : undefined;
    const score = formatScore(props.photo.score, getLocale());

    return (
        <div className="group relative aspect-2/3 cursor-pointer overflow-hidden rounded-12 bg-panel shadow-poster transition hover:z-1 hover:scale-105">
            <TmdbImage
                kind="profile"
                path={ props.photo.path }
                alt={ onOpen ? '' : props.alt }
                sizes={ props.sizes }
                className="size-full object-cover object-[center_20%]"
            />
            { score ? (
                <span className="pointer-events-none absolute inset-0 flex flex-wrap content-end items-end gap-1 rounded-12 soft-shade [--shade-color:--alpha(var(--color-bg)/85%)] [--shade-end:55%] p-2 opacity-0 transition group-hover:opacity-100">
                    <ImageBadge tone="dark">
                        <span className="sr-only">{ m.a11y_rating() }</span>
                        { ' ' }
                        <Star />
                        { score }
                    </ImageBadge>
                    { ' ' }
                    <ImageBadge tone="dark">{ m.count_votes({ count: props.photo.voteCount }) }</ImageBadge>
                </span>
            ) : null }
            <span className="pointer-events-none absolute inset-0 rounded-12 ring-1 ring-white/12 transition ring-inset group-hover:ring-2 group-hover:ring-lamp" />
            { onOpen ? (
                <button
                    type="button"
                    aria-label={ props.alt }
                    aria-haspopup="dialog"
                    className="absolute inset-0 rounded-12 focus-visible:-outline-offset-2"
                    onClick={ event => {
                        // WebKit на macOS не фокусує кнопку кліком миші, а
                        // `<dialog>` повертає фокус туди, де він був.
                        event.currentTarget.focus();
                        onOpen();
                    } }
                />
            ) : null }
        </div>
    );
}
