import { z } from 'zod';

import { movieCardRaw, toMovieCard } from './cards';
import { text } from './primitives';

// Hero головної (design.md, D5): картка фільму + опис, фон і жанри.
// TMDB у списку дає лише `genre_ids` — назви підставляє loadHomeHero зі
// списку жанрів, тож `genreIds` живе тільки на сервері між цими кроками.
export const heroItemRaw = movieCardRaw.extend({
    overview: text,
    backdrop_path: text,
    genre_ids: z.array(z.number()).nullish()
}).transform(raw => ({
    ...toMovieCard(raw),
    overview: raw.overview,
    backdropPath: raw.backdrop_path,
    genreIds: raw.genre_ids ?? []
}));

export type HeroItem = Omit<z.output<typeof heroItemRaw>, 'genreIds'> & {
    genres: string[]
};

// `genre/movie/list` → id → назва мовою запиту.
export const genreList = z.object({
    genres: z.array(z.object({
        id: z.number(),
        name: text
    }))
}).transform(raw => new Map(raw.genres.flatMap(genre => {
    return genre.name ? [ [ genre.id, genre.name ] as const ] : [];
})));
