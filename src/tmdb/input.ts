import { z } from 'zod';

import { LOCALES } from '@/lib/locale';

// Спільні частини входу операцій (design.md, D2). Ізоморфний модуль: його
// імпортують x.ts — схеми входу server fn, що їх перевіряє `.validator()`
// до звернення в TMDB.

// TMDB не віддає сторінок понад 500. Те саме число обрізає `totalPages`
// у відповіді (schemas/cards.ts), тож межа запиту й відповіді не розійдуться.
export const MAX_PAGE = 500;

export const page = z.int().min(1).max(MAX_PAGE);

export const locale = z.enum(LOCALES);

export const id = z.int().positive();

// Сезон 0 — «Specials», реальний сезон у TMDB.
export const seasonNumber = z.int().min(0);
