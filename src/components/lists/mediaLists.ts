import type { Locale } from '@/lib/locale';
import { m } from '@/paraglide/messages';
import { MOVIE_LIST_TYPES, type MovieListType, TV_LIST_TYPES, type TvListType } from '@/tmdb/lists';

// Конфіг сторінок медіа-списків (page-lists, D6): Movie і TV — один вигляд
// (`MediaListPage`), різниця лише тут. Роути беруть звідси тип за
// замовчуванням, а `head()` — підписи для заголовка й опису документа.
//
// Тексти — функції `m.*`, а не рядки: модуль один на всі запити сервера,
// і рядок «заморозив» би мову першого запиту (CLAUDE.md, «Мова»).

export type Text = (inputs?: object, options?: { locale?: Locale }) => string;

export type MediaListConfig<TType extends string> = {
    types: readonly TType[],
    defaultType: TType,
    // h1 і крихта розділу
    title: Text,
    // доступне ім'я групи фільтрів
    filtersLabel: Text,
    lists: Record<TType, {
        // підпис фільтра й частина заголовка документа
        label: Text,
        // підзаголовок сторінки й опис документа
        description: Text
    }>
};

const movie: MediaListConfig<MovieListType> = {
    types: MOVIE_LIST_TYPES,
    defaultType: 'now_playing',
    title: m.nav_movies,
    filtersLabel: m.a11y_movie_lists,
    lists: {
        now_playing: { label: m.filter_now_playing, description: m.section_now_playing_movies },
        popular: { label: m.filter_popular, description: m.section_popular_movies },
        top_rated: { label: m.filter_top_rated, description: m.section_top_rated_movies },
        upcoming: { label: m.filter_upcoming, description: m.section_upcoming_movies }
    }
};

const tv: MediaListConfig<TvListType> = {
    types: TV_LIST_TYPES,
    defaultType: 'airing_today',
    title: m.nav_tv_shows,
    filtersLabel: m.a11y_tv_lists,
    lists: {
        airing_today: { label: m.filter_airing_today, description: m.section_airing_today_tv },
        on_the_air: { label: m.filter_on_the_air, description: m.section_on_the_air_tv },
        popular: { label: m.filter_popular, description: m.section_popular_tv },
        top_rated: { label: m.filter_top_rated, description: m.section_top_rated_tv }
    }
};

export const MEDIA_LISTS = { movie, tv };

export type MediaListMedia = keyof typeof MEDIA_LISTS;

// Тип списку для свого `media`: `MediaListType<'movie'>` — `MovieListType`.
export type MediaListType<TMedia extends MediaListMedia> = typeof MEDIA_LISTS[ TMedia ][ 'defaultType' ];
