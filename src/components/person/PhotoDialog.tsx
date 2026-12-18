import { useId } from 'react';

import { Star } from '@/components/icons';
import Badge from '@/components/ui/Badge';
import Modal from '@/components/ui/Modal';
import ModalStepper from '@/components/ui/ModalStepper';
import TmdbImage from '@/components/ui/TmdbImage';
import cn from '@/lib/cn';
import { formatScore } from '@/lib/format';
import { PHOTO_DIALOG_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { Photo } from '@/tmdb/schemas/details';

// Бейджі: 20/12 на mobile, 24/14 від md, як у модалці відео.
const BADGE = 'md:h-6 md:text-14';

type Props = {
    photos: readonly Photo[],
    // Ім'я людини — для імені модалки («Michael Fassbender, photo 3»).
    name: string,
    index: number,
    open: boolean,
    onStep: (delta: 1 | -1) => void,
    onClose: () => void
};

// Перегляд фото (spec «Photo viewer»; gallery-viewer-and-crew, D2; дошки
// PhotoModal / MobilePhotoModal): ← N / M → у шапці, фото цілком
// (`photo-frame`), під ним рейтинг і голоси.
//
// - Заголовок прихований: номер видно в лічильнику, ім'я — на сторінці. Він же
//   називає фото, тому `alt` порожній.
// - `key` картинки: під час кроку видно тло кадру, а не попереднє фото з новим
//   номером.
// - Вміст є лише у відкритій модалці: закрита не вантажить фото, а
//   `ModalStepper` не бачить кроків кільця й не забирає фокус.
export default function PhotoDialog(props: Props) {
    const titleId = useId();
    const photo = props.open ? props.photos[ props.index ] : undefined;
    const score = photo ? formatScore(photo.score, getLocale()) : null;
    const number = props.index + 1;
    const total = props.photos.length;

    return (
        <Modal
            open={ photo !== undefined }
            size="photo"
            labelledBy={ titleId }
            controls={ photo ? (
                <ModalStepper
                    index={ props.index }
                    total={ total }
                    previousLabel={ m.a11y_previous_photo() }
                    nextLabel={ m.a11y_next_photo() }
                    onStep={ props.onStep }
                />
            ) : null }
            onClose={ props.onClose }
        >
            { photo ? (
                <>
                    <h2
                        id={ titleId }
                        className="sr-only"
                    >
                        { m.a11y_photo({ name: props.name, number }) }
                    </h2>
                    <p
                        aria-live="polite"
                        className="sr-only"
                    >
                        { m.a11y_photo_position({ number, total }) }
                    </p>
                    <div className="photo-frame self-center overflow-hidden rounded-12 bg-panel">
                        <TmdbImage
                            key={ photo.path }
                            kind="profile"
                            path={ photo.path }
                            alt=""
                            sizes={ PHOTO_DIALOG_SIZES }
                            className="size-full object-cover"
                            eager
                        />
                    </div>
                    { score ? (
                        <div className="flex flex-wrap items-center justify-center gap-2">
                            <Badge
                                tone="neutral"
                                size="sm"
                                className={ BADGE }
                            >
                                <span className="sr-only">{ m.a11y_rating() }</span>
                                { ' ' }
                                <Star
                                    className={
                                        cn([
                                            'size-3',
                                            'md:size-3.5'
                                        ])
                                    }
                                />
                                { score }
                            </Badge>
                            <Badge
                                tone="neutral"
                                size="sm"
                                className={ BADGE }
                            >
                                { m.count_votes({ count: photo.voteCount }) }
                            </Badge>
                        </div>
                    ) : null }
                </>
            ) : null }
        </Modal>
    );
}
