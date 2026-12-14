import Svg, { type IconProps } from './Svg';

export default function ArrowUp(props: IconProps) {
    return (
        <Svg
            { ...props }
            defaultSize={ 18 }
            strokeWidth={ 2.4 }
        >
            <path d="M12 19V5M6 11l6-6 6 6" />
        </Svg>
    );
}
