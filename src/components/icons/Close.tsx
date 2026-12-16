import Svg, { type IconProps } from './Svg';

export default function Close(props: IconProps) {
    return (
        <Svg
            { ...props }
            defaultSize={ 18 }
            strokeWidth={ 2.4 }
        >
            <path d="M6 6l12 12M18 6 6 18" />
        </Svg>
    );
}
