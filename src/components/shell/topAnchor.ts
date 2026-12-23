// Початок документа й основна область — цілі фокуса в `RootDocument`.
export const TOP_ID = 'top';
export const CONTENT_ID = 'content';

export function focusTop() {
    document.getElementById(TOP_ID)?.focus({ preventScroll: true });
}

// «Нагору» (D12): прокрутка на початок і фокус на `#top`, щоб наступний Tab
// пішов з початку документа. Під `reduce` — миттєво; перевірка в момент
// кліку, без підписки на `matchMedia`.
export function scrollToTop(event: { preventDefault: () => void }) {
    event.preventDefault();

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    focusTop();
}

export const TOP_SENTINEL_ID = 'top-sentinel';
