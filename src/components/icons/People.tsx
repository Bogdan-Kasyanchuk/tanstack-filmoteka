import Svg, { type IconProps } from './Svg';

export default function People(props: IconProps) {
    return (
        <Svg
            { ...props }
            defaultSize={ 22 }
            strokeWidth={ 2 }
        >
            <circle
                cx="9"
                cy="8"
                r="3.5"
            />
            <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
            <path d="M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6" />
        </Svg>
    );
}
