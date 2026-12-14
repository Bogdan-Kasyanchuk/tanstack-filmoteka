import Svg, { type IconProps } from './Svg';

export default function Retry(props: IconProps) {
    return (
        <Svg
            { ...props }
            defaultSize={ 18 }
            strokeWidth={ 2.4 }
        >
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
        </Svg>
    );
}
