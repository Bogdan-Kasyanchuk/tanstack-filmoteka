import Svg, { type IconProps } from './Svg';

export default function Home(props: IconProps) {
    return (
        <Svg
            { ...props }
            defaultSize={ 22 }
            strokeWidth={ 2 }
        >
            <path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
        </Svg>
    );
}
