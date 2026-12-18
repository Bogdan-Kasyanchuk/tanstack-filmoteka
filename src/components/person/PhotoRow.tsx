import cn from '@/lib/cn';
import { PHOTO_ROW_SIZES } from '@/lib/imageSizes';
import { m } from '@/paraglide/messages';
import type { Photo } from '@/tmdb/schemas/details';

import GalleryPhoto from './GalleryPhoto';

type Props = {
    photos: readonly Photo[],
    // Ім'я людини — для `alt` («Michael Fassbender, photo 1»).
    name: string,
    // Поруч є кільце: без JS обидва ховає `NO_SCRIPT_CSS`, а всі фото показує
    // `<noscript>` — інакше вони дублювалися б.
    paired?: boolean,
    // Відкрити фото з цим номером (від нуля) у модалці.
    onOpen?: (index: number) => void,
    className?: string
};

// Фото рядом (spec «Photo gallery»; page-person, D5; дошка PersonGallery):
// 3 / 5 / 6 / 8 колонок — межі `galleryRowFrom`, gap 8, від lg 12. Менше фото —
// зайняті ліві колонки. Після гідратації кожне фото — кнопка (`onOpen`). Без JS та сама сітка показує всі фото в кілька рядів.
export default function PhotoRow(props: Props) {
    return (
        <ul
            data-photo-row={ props.paired ? '' : undefined }
            className={
                cn(
                    [
                        'grid grid-cols-3 gap-2',
                        'md:grid-cols-5',
                        'lg:grid-cols-6 lg:gap-3',
                        'xl:grid-cols-8'
                    ],
                    props.className
                )
            }
        >
            { props.photos.map((photo, index) => (
                <li key={ photo.path }>
                    <GalleryPhoto
                        photo={ photo }
                        alt={ m.a11y_photo({ name: props.name, number: index + 1 }) }
                        sizes={ PHOTO_ROW_SIZES }
                        onOpen={ props.onOpen && (() => {
                            props.onOpen?.(index);
                        }) }
                    />
                </li>
            )) }
        </ul>
    );
}
