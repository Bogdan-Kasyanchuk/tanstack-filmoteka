import type { ComponentType } from 'react';

import { Facebook, type IconProps, Imdb, Instagram, TikTok, Wikidata, XLogo, YouTube } from '@/components/icons';
import { iconButtonClasses } from '@/components/ui/classes';
import type { SocialLink } from '@/tmdb/schemas/details';

// Назви мереж — власні, не перекладаються (баг 9.3: доступне ім'я — назва
// мережі, а не сирий ключ TMDB).
export const SOCIAL_LABELS: Record<SocialLink[ 'provider' ], string> = {
    imdb: 'IMDb',
    wikidata: 'Wikidata',
    facebook: 'Facebook',
    instagram: 'Instagram',
    x: 'X',
    tiktok: 'TikTok',
    youtube: 'YouTube'
};

const ICONS: Record<SocialLink[ 'provider' ], ComponentType<IconProps>> = {
    imdb: Imdb,
    wikidata: Wikidata,
    facebook: Facebook,
    instagram: Instagram,
    x: XLogo,
    tiktok: TikTok,
    youtube: YouTube
};

type Props = {
    links: readonly SocialLink[]
};

// Соцмережі тайтлу в hero (spec «Details hero»): кнопки 40 — як іконки
// хедера (`iconButtonClasses`: рамка, фон, hover і натискання; рішення
// користувача 2026-12-16 замість дошок `.soc` без фону). Нова вкладка. Немає
// посилань — немає й рядка.
export default function SocialLinks(props: Props) {
    if (props.links.length === 0) {
        return null;
    }

    return (
        <ul className="flex flex-wrap gap-2">
            { props.links.map(link => {
                const Icon = ICONS[ link.provider ];

                return (
                    <li key={ link.provider }>
                        <a
                            href={ link.url }
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={ SOCIAL_LABELS[ link.provider ] }
                            className={ iconButtonClasses('square', 'text-white') }
                        >
                            <Icon />
                        </a>
                    </li>
                );
            }) }
        </ul>
    );
}
