// «Нагору» (D12): прокрутка на початок і фокус на `#top`, щоб наступний Tab
// пішов з початку документа. Під `reduce` — миттєво; перевірка в момент
// кліку, без підписки на `matchMedia`.
export function scrollToTop(event: { preventDefault: () => void }) {
    event.preventDefault();

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    document.getElementById('top')?.focus({ preventScroll: true });
}

export const TOP_SENTINEL_ID = 'top-sentinel';
