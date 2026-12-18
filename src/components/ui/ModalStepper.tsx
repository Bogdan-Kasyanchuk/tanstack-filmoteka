import { useEffect, useId, useRef } from 'react';

import { ChevronLeft, ChevronRight } from '@/components/icons';

import IconButton from './IconButton';

type Props = {
    index: number,
    total: number,
    previousLabel: string,
    nextLabel: string,
    onStep: (delta: 1 | -1) => void
};

// Стрілки й лічильник «N / M» у шапці модалки — відео й фото
// (gallery-viewer-and-crew, D3). На краях стрілки неактивні.
//
// Натиснута стрілка, що стала неактивною, губить фокус, і він випав би з
// модалки на `body` — ефект переводить його на протилежну. Епізод
// (`EpisodeDialog`) має свої стрілки: там це посилання роутера.
export default function ModalStepper(props: Props) {
    const id = useId();
    const previousId = `${ id }-previous`;
    const nextId = `${ id }-next`;
    const isFirst = props.index === 0;
    const isLast = props.index === props.total - 1;

    // Перший рендер пропускаємо: фокус при відкритті ставить `showModal()`.
    const shownIndex = useRef(props.index);

    useEffect(() => {
        if (shownIndex.current === props.index) {
            return;
        }

        shownIndex.current = props.index;

        // Chromium знімає фокус з вимкненої кнопки сам, решта лишає його на ній.
        const active = document.activeElement;

        if (active !== document.body && !active?.matches(':disabled')) {
            return;
        }

        if (isLast) {
            document.getElementById(previousId)?.focus();
        } else if (isFirst) {
            document.getElementById(nextId)?.focus();
        }
    }, [ props.index, isFirst, isLast, previousId, nextId ]);

    return (
        <>
            <IconButton
                id={ previousId }
                label={ props.previousLabel }
                shape="round"
                disabled={ isFirst }
                onClick={ () => {
                    props.onStep(-1);
                } }
            >
                <ChevronLeft />
            </IconButton>
            <span className="w-[7ch] shrink-0 text-center text-12 font-bold whitespace-nowrap tabular-nums">
                <span className="text-white">{ props.index + 1 }</span>
                { ' ' }
                <span className="text-dim">{ `/ ${ props.total }` }</span>
            </span>
            <IconButton
                id={ nextId }
                label={ props.nextLabel }
                shape="round"
                disabled={ isLast }
                onClick={ () => {
                    props.onStep(1);
                } }
            >
                <ChevronRight />
            </IconButton>
        </>
    );
}
