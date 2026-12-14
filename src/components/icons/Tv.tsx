import Svg, { type IconProps } from './Svg';

export default function Tv(props: IconProps) {
    return (
        <Svg
            { ...props }
            defaultSize={ 22 }
            strokeWidth={ 2 }
        >
            <rect
                x="3"
                y="6"
                width="18"
                height="13"
                rx="2"
            />
            <path d="m8 2 4 4 4-4" />
        </Svg>
    );
}
