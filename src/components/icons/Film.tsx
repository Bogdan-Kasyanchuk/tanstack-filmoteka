import Svg, { type IconProps } from './Svg';

export default function Film(props: IconProps) {
    return (
        <Svg
            { ...props }
            defaultSize={ 22 }
            strokeWidth={ 2 }
        >
            <rect
                x="3"
                y="4"
                width="18"
                height="16"
                rx="2"
            />
            <path d="M3 9h18M8 4v5M16 4v5" />
        </Svg>
    );
}
