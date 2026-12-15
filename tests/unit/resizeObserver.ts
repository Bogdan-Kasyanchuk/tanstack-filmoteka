import { vi } from 'vitest';

// jsdom не має `ResizeObserver`. Стаб запам'ятовує спостерігачів, а тест сам
// «повідомляє» про зміну розміру — розкладки jsdom не рахує.
//
//   const observers = stubResizeObserver();
//   observers.at(-1)?.report();
export class FakeResizeObserver {
    readonly targets = new Set<Element>();
    disconnected = false;

    private readonly callback: ResizeObserverCallback;

    constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
    }

    observe(target: Element) {
        this.targets.add(target);
    }

    unobserve(target: Element) {
        this.targets.delete(target);
    }

    disconnect() {
        this.targets.clear();
        this.disconnected = true;
    }

    // Подія «розмір змінився» для всіх спостережуваних елементів.
    report() {
        const entries = [ ...this.targets ].map(target => ({ target }) as ResizeObserverEntry);

        this.callback(entries, this as unknown as ResizeObserver);
    }
}

export function stubResizeObserver() {
    const observers: FakeResizeObserver[] = [];

    vi.stubGlobal('ResizeObserver', class extends FakeResizeObserver {
        constructor(callback: ResizeObserverCallback) {
            super(callback);
            observers.push(this);
        }
    });

    return observers;
}
