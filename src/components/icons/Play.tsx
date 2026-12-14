import Svg, { type IconProps } from './Svg';

export default function Play(props: IconProps) {
    return (
        <Svg
            { ...props }
            defaultSize={ 20 }
            strokeWidth={ 2.2 }
        >
            <path d="M7 4v16l13-8z" />
        </Svg>
    );
}
