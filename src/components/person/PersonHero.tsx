import Initials from '@/components/cards/Initials';
import HeroPoster from '@/components/details/HeroPoster';
import SocialLinks from '@/components/details/SocialLinks';
import Badge from '@/components/ui/Badge';
import Breadcrumbs from '@/components/ui/Breadcrumbs';
import { CONTAINER } from '@/components/ui/classes';
import TmdbImage from '@/components/ui/TmdbImage';
import cn from '@/lib/cn';
import { departmentLabel } from '@/lib/tmdbLabels';
import { m } from '@/paraglide/messages';
import type { Person } from '@/tmdb/schemas/person';

type Props = {
    person: Person
};

// Бейджі hero: 20/12 на mobile, 24/14 від md (журнал «Бейджі»).
const BADGE = cn([
    'uppercase',
    'md:h-6 md:text-14'
]);

// Hero людини (spec «Person hero»; page-person, D2; дошки Person / MobilePerson).
//
// - Ті самі цеглини й класи сітки, що в `SeasonHero`, інші частини — тому свій
//   компонент, а не пропси.
// - Фон — те саме фото під `hero-shade`, декор. Для `sizes="100vw"` браузер
//   бере h632 — на екранах 2x той самий файл, що й у фото поруч (O11).
//   Без фото фону немає зовсім: лишається фон сторінки.
// - Фото — `HeroPoster kind="profile"`, без фото — ініціали. Доступне ім'я дає
//   h1, тож картинки — `alt=""`.
// - Mobile — сітка [фото 136 | бейджі + h1], соцмережі рядком під нею; від md
//   — колонка поруч з фото, низ по низу фото (на mobile вона — `contents`).
export default function PersonHero(props: Props) {
    const person = props.person;
    const hasBadges = person.department !== null || person.adult;

    return (
        <section
            className="relative overflow-hidden"
            data-tilt-area
        >
            { person.profilePath ? (
                <div
                    aria-hidden="true"
                    className={
                        cn([
                            'absolute inset-x-0 top-0 h-60',
                            'md:bottom-0 md:h-auto'
                        ])
                    }
                >
                    <TmdbImage
                        kind="profile"
                        path={ person.profilePath }
                        alt=""
                        sizes="100vw"
                        className="size-full object-cover object-[center_20%]"
                        lowPriority
                        eager
                    />
                    <div className="absolute inset-0 hero-shade" />
                </div>
            ) : null }
            <div
                className={
                    cn([
                        CONTAINER,
                        'relative pt-4',
                        'md:pt-8 md:pb-5'
                    ])
                }
            >
                <Breadcrumbs
                    items={ [
                        { label: m.nav_people(), to: '/people' },
                        { label: person.name }
                    ] }
                    overImage
                />
                <div
                    className={
                        cn([
                            'mt-5 grid grid-cols-[136px_minmax(0,1fr)] gap-5',
                            'md:flex md:items-end md:gap-10'
                        ])
                    }
                >
                    <HeroPoster
                        kind="profile"
                        posterPath={ person.profilePath }
                        title={ person.name }
                        fallback={ <Initials name={ person.name } /> }
                    />
                    <div
                        className={
                            cn([
                                'contents',
                                'md:flex md:min-w-0 md:flex-1 md:flex-col md:gap-5'
                            ])
                        }
                    >
                        { /* `self-end` — до низу фото в сітці mobile; від md батько —
                            flex-стовпчик, і там він зсунув би блок праворуч. */ }
                        <div
                            className={
                                cn([
                                    'col-start-2 flex flex-col gap-5 self-end',
                                    'md:self-auto'
                                ])
                            }
                        >
                            { hasBadges ? (
                                <div className="flex flex-wrap items-center gap-2">
                                    { person.department ? (
                                        <Badge
                                            tone="accent"
                                            size="sm"
                                            className={ BADGE }
                                        >
                                            { departmentLabel(person.department) }
                                        </Badge>
                                    ) : null }
                                    { person.adult ? (
                                        <Badge
                                            tone="adult"
                                            size="sm"
                                            className={ BADGE }
                                        >
                                            18+
                                        </Badge>
                                    ) : null }
                                </div>
                            ) : null }
                            <h1
                                className={
                                    cn([
                                        'font-display text-36 leading-[0.95] font-extrabold wrap-anywhere uppercase',
                                        'md:text-56 md:leading-[0.92]',
                                        'lg:text-72',
                                        'xl:text-88'
                                    ])
                                }
                            >
                                { person.name }
                            </h1>
                        </div>
                        { person.socialLinks.length > 0 ? (
                            <div
                                className={
                                    cn([
                                        'col-span-2',
                                        'md:col-span-1'
                                    ])
                                }
                            >
                                <SocialLinks links={ person.socialLinks } />
                            </div>
                        ) : null }
                    </div>
                </div>
            </div>
        </section>
    );
}
