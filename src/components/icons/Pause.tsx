import Svg, { type IconProps } from './Svg';

// Пауза автопрокрутки hero (page-home; дошки Main / Mobile).
export default function Pause(props: IconProps) {
    return (
        <Svg
            { ...props }
            defaultSize={ 18 }
            strokeWidth={ 2.6 }
        >
            <path d="M9 5v14M15 5v14" />
        </Svg>
    );
}
