import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';

import type { Locale } from './locale';

// Заголовок документа сторінки списку (page-lists, D5): розділ, поточні
// фільтри й номер сторінки понад першу — «Movies: Top rated, page 2».
// Шаблон « | Filmoteka» додає seo().
//
// Розділ і фільтри приходять уже перекладеними (`m.*()` у head()). Мова тут
// потрібна лише для «page N»; без `locale` — мова поточного запиту чи
// сторінки, взята в момент виклику.
export function listTitle(section: string, filters: readonly string[], page: number, locale: Locale = getLocale()) {
    const title = filters.length > 0 ? `${ section }: ${ filters.join(', ') }` : section;

    return page > 1 ? `${ title }, ${ m.label_page({ page }, { locale }) }` : title;
}
