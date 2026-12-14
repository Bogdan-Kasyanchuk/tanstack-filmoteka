import Svg, { type IconProps } from './Svg';

export default function Search(props: IconProps) {
    return (
        <Svg
            { ...props }
            defaultSize={ 18 }
            strokeWidth={ 2.2 }
        >
            <circle
                cx="11"
                cy="11"
                r="7"
            />
            <path d="m20 20-3.5-3.5" />
        </Svg>
    );
}
