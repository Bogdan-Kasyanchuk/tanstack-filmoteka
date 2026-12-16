import { m } from '@/paraglide/messages';
import type { MediaDetails } from '@/tmdb/schemas/media';

// Секції сторінки деталей, що мають пункт у табах (page-movie-tv-details, D5).
// Одне джерело для табів і для рендеру секцій: сторінка показує секцію, лише
// якщо вона є в цьому списку, тож пункт і секція не розходяться.
export type SectionId = 'seasons' | 'cast' | 'crew' | 'videos' | 'networks' | 'companies' | 'recommendations' | 'reviews';

export type DetailsSection = {
    id: SectionId,
    label: string,
    // `null` — лічильника немає (Recommendations)
    count: number | null
};

// Скільки різних людей у crew: людина в Directing і Writing — одна (D10).
export function crewPeopleCount(details: MediaDetails) {
    return new Set(details.crew.flatMap(department => department.people.map(person => person.id))).size;
}

// `reviewsTotal` — `totalResults` першої сторінки відгуків TMDB, або `null`,
// коли секції Reviews немає (запит упав чи немає жодного відгуку з текстом, D2).
// Підписи — `m.*` у момент виклику: мова поточного рендеру.
export function detailsSections(details: MediaDetails, reviewsTotal: number | null): DetailsSection[] {
    const tv = details.media === 'tv' ? details : null;
    const candidates: [ SectionId, () => string, number, boolean? ][] = [
        [ 'seasons', m.section_seasons, tv?.seasons.length ?? 0 ],
        [ 'cast', m.section_cast, details.cast.length ],
        [ 'crew', m.section_crew, crewPeopleCount(details) ],
        [ 'videos', m.section_videos, details.videos.length ],
        [ 'networks', m.section_networks, tv?.networks.length ?? 0 ],
        [ 'companies', m.section_production_companies, details.productionCompanies.length ],
        [ 'recommendations', m.section_recommendations, details.recommendations.results.length, false ],
        [ 'reviews', m.section_reviews, reviewsTotal ?? 0 ]
    ];

    return candidates.flatMap(([ id, label, count, counted = true ]) => {
        return count > 0 ? [ { id, label: label(), count: counted ? count : null } ] : [];
    });
}
