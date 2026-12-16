import type { MouseEvent } from 'react';

// Звичайний клік лівою кнопкою без модифікаторів. Ctrl/Cmd/Shift/Alt чи
// середня кнопка — «відкрити в новій вкладці / вікні»: їх лишаємо браузеру,
// а не перехоплюємо (таби секцій, прев'ю відео, page-movie-tv-details).
export function isPlainClick(event: MouseEvent) {
    return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
