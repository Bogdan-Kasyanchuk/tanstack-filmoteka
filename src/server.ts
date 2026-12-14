import handler, { createServerEntry } from '@tanstack/react-start/server-entry';

// Перший імпорт серверної точки входу: розбір env падає до обробки запитів.
import '@/env.server';

import { paraglideMiddleware } from '@/paraglide/server';

// Межа мови на сервері (i18n-routing, D2, D3). Middleware:
// - на запит документа з неканонічною адресою (`/en/x`, `/UK/x`, `/uk/`)
//   відповідає 307 на канонічну;
// - кладе мову з URL в AsyncLocalStorage, тож `getLocale()` у loader'ах,
//   `head()` і shell — мова саме цього запиту, навіть під паралельними запитами.
//
// Хендлеру йде оригінальний `request`, а не змінений middleware: префікс
// знімає `rewrite.input` роутера (src/router.tsx). Зняти його двічі —
// петля редиректів.
export default createServerEntry({
    fetch(request) {
        return paraglideMiddleware(request, () => handler.fetch(request));
    }
});
