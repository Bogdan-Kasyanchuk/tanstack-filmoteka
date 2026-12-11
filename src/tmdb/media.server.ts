import { cacheFor } from './cache.server';
import { fetchTmdb, mediaLanguages } from './fetch.server';
import type { MediaDetailsInput, MediaPageInput, ReviewsInput } from './media';
import { ensurePageInRange, mediaCard, pageOf } from './schemas/cards';
import { MEDIA_DETAILS_APPEND, type MediaDetails, movieDetails, tvDetails } from './schemas/media';
import { review } from './schemas/reviews';

// Деталі, credits, відео, соцмережі, перша сторінка рекомендацій і ознака
// схожих — одним запитом. Неіснуючий id: TMDB 404 → notFound() у fetchTmdb.
export async function loadMediaDetails(input: MediaDetailsInput): Promise<MediaDetails> {
    const result = await fetchTmdb(`${ input.media }/${ input.id }`, {
        schema: input.media === 'movie' ? movieDetails(input.locale) : tvDetails(input.locale),
        locale: input.locale,
        params: {
            append_to_response: MEDIA_DETAILS_APPEND,
            include_video_language: mediaLanguages(input.locale)
        }
    });

    cacheFor('details');

    return result;
}

async function loadMediaPage(input: MediaPageInput, list: 'recommendations' | 'similar') {
    const result = await fetchTmdb(`${ input.media }/${ input.id }/${ list }`, {
        schema: pageOf(mediaCard(input.media)),
        locale: input.locale,
        params: { page: input.page }
    });

    ensurePageInRange(result, input.page);
    cacheFor('details');

    return result;
}

export function loadRecommendations(input: MediaPageInput) {
    return loadMediaPage(input, 'recommendations');
}

export function loadSimilar(input: MediaPageInput) {
    return loadMediaPage(input, 'similar');
}

export async function loadReviews(input: ReviewsInput) {
    const result = await fetchTmdb(`${ input.media }/${ input.id }/reviews`, {
        schema: pageOf(review),
        locale: 'en',
        params: { page: input.page }
    });

    ensurePageInRange(result, input.page);
    cacheFor('details');

    return result;
}
