import type { ReactNode } from 'react';

import { NoImage } from '@/components/icons';
import TmdbImage from '@/components/ui/TmdbImage';
import cn from '@/lib/cn';
import { ROW_IMAGE_SIZES } from '@/lib/imageSizes';

// Каркас рядка-посилання (дошки `.rowcard` і `.rc`): фільмографія людини
// (`CreditRow`) і попап пошуку (`SearchRow`; зміна search, D8).
//
// Обводка фокуса — всередину: рядки фільмографії мають `content-visibility`
// (`credit-lazy`), а рядки попапа лежать у прокрутці — все за межами рядка
// браузер обрізав би.
export const ROW_LINK = cn([
    'flex w-full min-w-0 items-center gap-2 rounded-12 border border-white/6 bg-surface p-2 text-text transition hover:border-white/12 hover:bg-raised focus-visible:-outline-offset-2',
    'md:gap-3 md:p-3'
]);

export const ROW_TEXT = 'flex min-w-0 flex-1 flex-col gap-2';

export const ROW_TITLE = cn([
    'truncate text-14 font-bold',
    'md:text-16'
]);

type Props = {
    kind: 'poster' | 'profile',
    path: string | null,
    // Замість картинки, якої немає; типово — іконка.
    fallback?: ReactNode
};

// Картинка рядка 44 × 66. Декоративна: назва — поруч, у тексті посилання.
export function RowImage(props: Props) {
    return (
        <span className="flex aspect-2/3 w-11 shrink-0 items-center justify-center overflow-hidden rounded-12 bg-raised">
            { props.path ? (
                <TmdbImage
                    kind={ props.kind }
                    path={ props.path }
                    alt=""
                    sizes={ ROW_IMAGE_SIZES }
                    className="size-full object-cover"
                />
            ) : props.fallback ?? (
                <NoImage
                    size={ 20 }
                    className="text-dim"
                />
            ) }
        </span>
    );
}
