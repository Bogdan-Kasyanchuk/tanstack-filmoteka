import { TOP_SENTINEL_ID } from './topAnchor';

// Невидима смуга заввишки з екран на початку сторінки (D12). Коли вона
// повністю поза екраном — перший екран прокручено, і `ScrollToTop` видно.
export default function TopSentinel() {
    return (
        <div
            id={ TOP_SENTINEL_ID }
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 h-screen w-px"
        />
    );
}
