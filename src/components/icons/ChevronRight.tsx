import Svg, { type IconProps } from './Svg';

export default function ChevronRight(props: IconProps) {
    return (
        <Svg
            { ...props }
            defaultSize={ 18 }
            strokeWidth={ 2.4 }
        >
            <path d="m9 6 6 6-6 6" />
        </Svg>
    );
}
