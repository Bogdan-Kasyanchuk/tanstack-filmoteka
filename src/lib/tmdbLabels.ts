import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';

import type { Locale } from './locale';

// Підписи значень, які TMDB віддає англійською незалежно від `language`
// (i18n-routing, D7; баг 6.2). Заміна хука useTmdbLabels старого проекту.
//
// Не хук: повідомлення Paraglide — звичайні функції без контексту React,
// тож підпис можна взяти в компоненті, `loader`, `head()` чи тесті.
// Без `locale` — мова поточного запиту чи сторінки (`getLocale()`), тести
// передають її явно. Невідоме значення — як його дала TMDB.

type Message = (inputs: Record<string, never>, options: { locale: Locale }) => string;

function labeler(labels: Record<string, Message>) {
    return (value: string, locale: Locale = getLocale()) => {
        // `hasOwn`: «toString» від TMDB не має знайти метод прототипу.
        const message = Object.hasOwn(labels, value) ? labels[ value ] : undefined;

        return message ? message({}, { locale }) : value;
    };
}

// Відділ crew і персони (`known_for_department`). Посади (`job`) не
// перекладаємо — design.md, Non-Goals.
export const departmentLabel = labeler({
    'Acting': m.department_acting,
    'Art': m.department_art,
    'Camera': m.department_camera,
    'Costume & Make-Up': m.department_costume_make_up,
    'Creator': m.department_creator,
    'Crew': m.department_crew,
    'Directing': m.department_directing,
    'Editing': m.department_editing,
    'Lighting': m.department_lighting,
    'Production': m.department_production,
    'Sound': m.department_sound,
    'Visual Effects': m.department_visual_effects,
    'Writing': m.department_writing
});

export const showTypeLabel = labeler({
    'Documentary': m.show_type_documentary,
    'Miniseries': m.show_type_miniseries,
    'News': m.show_type_news,
    'Reality': m.show_type_reality,
    'Scripted': m.show_type_scripted,
    'Talk Show': m.show_type_talk_show,
    'Video': m.show_type_video
});

export const episodeTypeLabel = labeler({
    standard: m.episode_type_standard,
    finale: m.episode_type_finale,
    mid_season: m.episode_type_mid_season
});

export const videoTypeLabel = labeler({
    'Behind the Scenes': m.video_type_behind_the_scenes,
    'Clip': m.video_type_clip,
    'Featurette': m.video_type_featurette,
    'Teaser': m.video_type_teaser,
    'Trailer': m.video_type_trailer
});
