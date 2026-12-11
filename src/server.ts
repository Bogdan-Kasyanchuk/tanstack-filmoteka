import handler, { createServerEntry } from '@tanstack/react-start/server-entry';

// Перший імпорт серверної точки входу: розбір env падає до обробки запитів.
import '@/env.server';

export default createServerEntry({
    fetch(request) {
        return handler.fetch(request);
    }
});
