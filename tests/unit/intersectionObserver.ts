import { vi } from 'vitest';

// jsdom не має `IntersectionObserver`. Стаб запам'ятовує кожного спостерігача,
// а тест сам «повідомляє» про перетин — так перевіряється реакція компонента
// без справжньої розкладки (jsdom її не рахує).
//
//   const observers = stubIntersectionObserver();
//   observers.at(-1)?.report(target, true);
export class FakeIntersectionObserver {
    readonly targets = new Set<Element>();
    readonly options: IntersectionObserverInit | undefined;
    disconnected = false;

    private readonly callback: IntersectionObserverCallback;

    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        this.callback = callback;
        this.options = options;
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

    takeRecords() {
        return [];
    }

    // Подія «target став видимим / зник», як від браузера. `ratio` — частка
    // елемента на екрані, для спостерігачів з `threshold` більше нуля.
    report(target: Element, isIntersecting: boolean, ratio = isIntersecting ? 1 : 0) {
        const entry = {
            target,
            isIntersecting,
            intersectionRatio: ratio
        } as IntersectionObserverEntry;

        this.callback([ entry ], this as unknown as IntersectionObserver);
    }
}

export function stubIntersectionObserver() {
    const observers: FakeIntersectionObserver[] = [];

    vi.stubGlobal('IntersectionObserver', class extends FakeIntersectionObserver {
        constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
            super(callback, options);
            observers.push(this);
        }
    });

    return observers;
}
