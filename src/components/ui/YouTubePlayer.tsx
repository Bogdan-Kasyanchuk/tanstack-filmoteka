import { useEffect, useRef } from 'react';

type Props = {
    // ключ YouTube
    videoKey: string,
    // назва відео — доступне ім'я iframe
    title: string,
    // фокус на програвач після появи: прев'ю, на якому стояв фокус, зникло, а
    // клавіатура одразу керує відео (модалка епізоду, D8)
    autoFocus?: boolean
};

// Програвач YouTube (spec ui-kit «Video previews and player»;
// page-season-episode-modal, D8): iframe без cookie (`youtube-nocookie.com`),
// відтворення одразу, без схожих відео з інших каналів наприкінці. Кадр 16:9,
// р12. Один на проект: його беруть відео-модалка деталей і таб Media модалки
// епізоду. Розмонтування iframe зупиняє відтворення — на цьому стоїть «одне
// відео за раз».
//
// `autoFocus` — свій ефект, а не атрибут: React фокусує на монтуванні лише
// поля й кнопки, iframe — ні.
export default function YouTubePlayer(props: Props) {
    const iframeRef = useRef<HTMLIFrameElement>(null);

    useEffect(() => {
        if (props.autoFocus) {
            iframeRef.current?.focus();
        }
    }, [ props.autoFocus ]);

    return (
        <div className="aspect-video overflow-hidden rounded-12 bg-black">
            <iframe
                ref={ iframeRef }
                src={ `https://www.youtube-nocookie.com/embed/${ props.videoKey }?autoplay=1&rel=0` }
                title={ props.title }
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                className="size-full border-0"
                allowFullScreen
            />
        </div>
    );
}
