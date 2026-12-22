import { z } from 'zod';

import { text } from './primitives';
import { parseReviewText } from './reviewText';

// Відгук (design.md, D5). Відгуки TMDB майже всі англійською, тож операція
// завжди просить en-US і ділить кеш між мовами сторінки (O6).

// TMDB часом кладе в avatar_path абсолютну URL (gravatar) зі слешем
// попереду: `/https://…`. Тоді це вже не шлях TMDB — прибираємо слеш тут,
// щоб картинка не вгадувала.
function avatarPath(path: string | null) {
    return path && /^\/https?:\/\//.test(path) ? path.slice(1) : path;
}

export const review = z.object({
    id: z.string(),
    author: text,
    author_details: z.object({
        name: text,
        username: text,
        avatar_path: text,
        // оцінки може не бути — тоді null, а не 0 (баг 5.1)
        rating: z.number().nullish()
    }),
    content: z.string(),
    created_at: text,
    updated_at: text
}).transform(raw => ({
    key: `review-${ raw.id }`,
    id: raw.id,
    author: {
        name: raw.author_details.name ?? raw.author ?? raw.author_details.username ?? '',
        username: raw.author_details.username,
        avatarPath: avatarPath(raw.author_details.avatar_path)
    },
    rating: raw.author_details.rating ?? null,
    // фрагменти без розмітки; [] — тексту немає (баг 5.6)
    content: parseReviewText(raw.content),
    createdAt: raw.created_at,
    updatedAt: raw.updated_at
}));

export type Review = z.output<typeof review>;
