import { useHydrated } from '@tanstack/react-router';

import { Play } from '@/components/icons';
import { formatDateTime } from '@/lib/format';
import { isPlainClick } from '@/lib/plainClick';
import { videoTypeLabel } from '@/lib/tmdbLabels';
import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import type { Video } from '@/tmdb/schemas/details';

import YouTubePlayer from './YouTubePlayer';

type Props = {
    video: Video,
    sizes: string,
    // Відкрити програвач на сторінці. Без нього (чи без JS) — посилання на YouTube.
    onOpen?: () => void,
    // Відео грає тут же (модалка епізоду, page-season-episode-modal, D8):
    // програвач на місці кадру, підпис під ним той самий, фокус — на програвач.
    playing?: boolean
};

// Кадри YouTube: mqdefault 320 × 180 (16:9) і hqdefault 480 × 360 (4:3, поля
// обрізає `object-cover`). Більших у кожного відео немає.
function thumbnail(key: string, name: 'mqdefault' | 'hqdefault') {
    return `https://i.ytimg.com/vi/${ key }/${ name }.jpg`;
}

// Прев'ю відео — фасад замість iframe (spec ui-kit «Video previews and player»;
// page-movie-tv-details, D6; O10): кадр 16:9 з play, назва до 2 рядків,
// «Тип · YouTube · дата».
//
// Це посилання на YouTube у новій вкладці — так прев'ю працює без JS. Після
// гідратації звичайний клік відкриває програвач на сторінці (`onOpen`), а
// Ctrl/Cmd-клік і середня кнопка лишаються браузеру. Скриптів і iframe
// YouTube до відкриття немає — лише кадр.
//
// Доступне ім'я — вміст: «Play», назва й підпис. `aria-label` сховав би підпис, і
// голосом за видимим текстом прев'ю було б не викликати (polish-a11y-perf, D3).
export default function VideoPreview(props: Props) {
    const hydrated = useHydrated();
    const locale = getLocale();
    const meta = [
        videoTypeLabel(props.video.type, locale),
        m.label_video_source(),
        formatDateTime(props.video.publishedAt, locale)
    ].filter(Boolean).join(' · ');
    const onOpen = hydrated ? props.onOpen : undefined;
    const caption = (
        <span className="flex min-w-0 flex-col gap-0.5">
            <span className="line-clamp-2 text-16 leading-[1.3] font-bold wrap-anywhere">{ props.video.name }</span>
            { ' ' }
            <span className="truncate text-12 font-medium text-muted">{ meta }</span>
        </span>
    );

    // Програвач — не всередині посилання: iframe у `<a>` — невалідна розмітка.
    if (props.playing) {
        return (
            <div className="flex min-w-0 flex-1 flex-col gap-2 text-text">
                <YouTubePlayer
                    videoKey={ props.video.key }
                    title={ props.video.name }
                    autoFocus
                />
                { caption }
            </div>
        );
    }

    return (
        <a
            href={ `https://www.youtube.com/watch?v=${ props.video.key }` }
            target="_blank"
            rel="noopener noreferrer"
            className="group flex min-w-0 flex-1 flex-col gap-2 rounded-12 text-text focus-visible:outline-offset-4"
            onClick={
                onOpen ? (event => {
                    if (isPlainClick(event)) {
                        event.preventDefault();
                        onOpen();
                    }
                }) : undefined
            }
        >
            <span className="relative block aspect-video overflow-hidden rounded-12 bg-panel">
                <img
                    src={ thumbnail(props.video.key, 'mqdefault') }
                    srcSet={ `${ thumbnail(props.video.key, 'mqdefault') } 320w, ${ thumbnail(props.video.key, 'hqdefault') } 480w` }
                    sizes={ props.sizes }
                    alt=""
                    width={ 320 }
                    height={ 180 }
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover"
                />
                <span className="absolute inset-0 m-auto flex size-15 items-center justify-center rounded-full border border-white/22 bg-bg/60 text-white backdrop-blur-sm transition group-hover:scale-108 group-hover:border-lamp group-hover:bg-lamp group-hover:text-lamp-ink">
                    <Play size={ 36 } />
                </span>
                <span className="sr-only">{ m.a11y_play_video() }</span>
            </span>
            { ' ' }
            { caption }
        </a>
    );
}
