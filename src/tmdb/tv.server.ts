import { notFound } from '@tanstack/react-router';

import { cacheFor } from './cache.server';
import { fetchTmdb, mediaLanguages } from './fetch.server';
import { translations } from './schemas/details';
import { EPISODE_APPEND, type Episode, type Season, episode, showWithSeason, toSeason } from './schemas/tv';
import type { EpisodeInput, SeasonInput } from './tv';

// Сезон разом з назвою й роком шоу — одним запитом (O4).
export async function loadSeason(input: SeasonInput): Promise<Season> {
    const result = await fetchTmdb(`tv/${ input.id }`, {
        schema: showWithSeason(input.season),
        locale: input.locale,
        params: { append_to_response: `season/${ input.season }` }
    });

    // Шоу є, сезону немає: TMDB відповідає 200 без ключа `season/{n}`.
    if (!result.season) {
        throw notFound();
    }

    let overview = result.season.overview;

    // en-фолбек опису сезону (баг 6.1): `append` у запиті шоу не вкладається,
    // тож окремий запит перекладів — лише коли український опис порожній.
    if (overview === null && input.locale !== 'en') {
        const english = await fetchTmdb(`tv/${ input.id }/season/${ input.season }/translations`, { schema: translations });

        overview = english?.overview ?? null;
    }

    cacheFor('details');

    return toSeason(result.show, result.season, overview);
}

// Епізод для модалки: опис, crew, каст із гостями, кадри, відео, IMDb/Wikidata —
// одним запитом. Без include_image_language TMDB в uk не віддає кадрів (D11).
export async function loadEpisode(input: EpisodeInput): Promise<Episode> {
    const result = await fetchTmdb(`tv/${ input.id }/season/${ input.season }/episode/${ input.episode }`, {
        schema: episode(input.locale),
        locale: input.locale,
        params: {
            append_to_response: EPISODE_APPEND,
            include_image_language: mediaLanguages(input.locale),
            include_video_language: mediaLanguages(input.locale)
        }
    });

    cacheFor('details');

    return result;
}
