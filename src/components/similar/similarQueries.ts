import { getLocale } from '@/paraglide/runtime';
import { mediaDetailsQueryOptions, similarQueryOptions } from '@/tmdb/media';
import type { Media } from '@/tmdb/schemas/cards';

// Опції запитів сторінки схожих (page-similar, D2).
//
// Фабрика, а не константа модуля (i18n-routing, D2): мова — з `getLocale()`
// у момент виклику. Вхід деталей — рівно той, що в `detailsQueries`, тож запис
// кешу деталей спільний (O5): перехід деталі ↔ схожі не запитує деталі вдруге.
// Тест similarQueries.test.ts звіряє ключі, щоб вони не розійшлися мовчки.
export function similarQueries(media: Media, id: number, page: number) {
    const locale = getLocale();

    return {
        details: mediaDetailsQueryOptions({ media, id, locale }),
        similar: similarQueryOptions({ media, id, page, locale })
    };
}
