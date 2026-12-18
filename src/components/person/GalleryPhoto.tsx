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
    sizes: string
};

// Фото галереї — і в ряду, і в кільці (spec «Photo gallery»; page-person, D5;
// дошка PersonGallery): 2:3, р12, рамка .12. На hover — збільшення, рамка лампи
// й знизу рейтинг фото та голоси. `hover:` Tailwind v4 діє лише на пристроях
// з курсором. Курсор-рука — рішення користувача 2026-12-18 (кліку фото не
// має). Фото без голосів (`score` — `null`) бейджів не має.
export default function GalleryPhoto(props: Props) {
    const score = formatScore(props.photo.score, getLocale());

    return (
        <div className="group relative aspect-2/3 cursor-pointer overflow-hidden rounded-12 bg-panel shadow-poster transition hover:z-1 hover:scale-105">
            <TmdbImage
                kind="profile"
                path={ props.photo.path }
                alt={ props.alt }
                sizes={ props.sizes }
                className="size-full object-cover object-[center_20%]"
            />
            { score ? (
                <span className="pointer-events-none absolute inset-0 flex flex-wrap content-end items-end gap-1 rounded-12 bg-linear-to-t from-bg/85 to-bg/0 to-55% p-2 opacity-0 transition group-hover:opacity-100">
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
        </div>
    );
}
