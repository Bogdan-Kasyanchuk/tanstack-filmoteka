import type { ReactNode } from 'react';

export type IconProps = {
    size?: number,
    className?: string
};

type Props = IconProps & {
    // Розмір за замовчуванням — той, у якому іконка стоїть на дошках.
    defaultSize: number,
    strokeWidth?: number,
    filled?: boolean,
    children: ReactNode
};

// Спільна обгортка inline-іконок (app-shell-design-system, D8): колір —
// `currentColor` батька, розмір — пропсом, для допоміжних технологій
// іконка не існує (ім'я дає кнопка чи посилання навколо неї).
export default function Svg(props: Props) {
    const size = props.size ?? props.defaultSize;

    return (
        <svg
            width={ size }
            height={ size }
            viewBox="0 0 24 24"
            fill={ props.filled ? 'currentColor' : 'none' }
            stroke={ props.filled ? 'none' : 'currentColor' }
            strokeWidth={ props.strokeWidth }
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
            className={ props.className }
        >
            { props.children }
        </svg>
    );
}
