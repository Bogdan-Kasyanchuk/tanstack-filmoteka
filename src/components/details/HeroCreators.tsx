import PersonRow from '@/components/ui/PersonRow';
import cn from '@/lib/cn';
import { m } from '@/paraglide/messages';
import type { TvDetails } from '@/tmdb/schemas/media';

type Props = {
    creators: TvDetails[ 'creators' ]
};

// Творці серіалу в hero (spec «Details hero»; page-movie-tv-details, D9;
// дошки TVShow / MobileTV). Підпис — `<p>`, а не заголовок: це частина hero,
// а не секція сторінки. Рядки людей без посади.
//
// Одна розмітка, місце — CSS: до `xl` блок стоїть над кнопками в колонці
// інфо (рядки з переносом), від `xl` — скляна панель 240 праворуч, верх — по
// верху бейджів (`absolute` у колонці інфо, яка тоді відступає праворуч на
// 240 + 40). Межа `xl`: лише з неї колонці інфо лишається ≥ 520.
export default function HeroCreators(props: Props) {
    if (props.creators.length === 0) {
        return null;
    }

    return (
        <div
            className={
                cn([
                    'flex flex-col gap-2',
                    'xl:absolute xl:top-0 xl:right-0 xl:w-60 xl:gap-4 xl:rounded-16 xl:border xl:border-white/8 xl:bg-bg/60 xl:p-5 xl:backdrop-blur-md'
                ])
            }
        >
            <p className="text-12 font-semibold tracking-[0.06em] text-muted uppercase">{ m.label_created_by() }</p>
            <ul
                className={
                    cn([
                        'flex flex-wrap gap-x-5 gap-y-3',
                        'xl:flex-col xl:flex-nowrap'
                    ])
                }
            >
                { props.creators.map(person => (
                    <li key={ person.key }>
                        <PersonRow person={ person } />
                    </li>
                )) }
            </ul>
        </div>
    );
}
