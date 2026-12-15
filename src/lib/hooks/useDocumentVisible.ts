import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
    document.addEventListener('visibilitychange', onChange);

    return () => {
        document.removeEventListener('visibilitychange', onChange);
    };
}

function getSnapshot() {
    return document.visibilityState === 'visible';
}

function getServerSnapshot() {
    return true;
}

// Вкладка видима (page-home, D4): у прихованій автопрокрутка hero стоїть.
export function useDocumentVisible() {
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
