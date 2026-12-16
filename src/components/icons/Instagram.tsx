import Svg, { type IconProps } from './Svg';

export default function Instagram(props: IconProps) {
    return (
        <Svg
            { ...props }
            defaultSize={ 20 }
            viewBox="0 0 22 22"
            filled
        >
            <path d="M6 2C3.79 2 2 3.79 2 6v10c0 2.21 1.79 4 4 4h10c2.21 0 4-1.79 4-4V6c0-2.21-1.79-4-4-4H6zM0 6c0-3.314 2.686-6 6-6h10c3.314 0 6 2.686 6 6v10c0 3.314-2.686 6-6 6H6c-3.314 0-6-2.686-6-6V6zm11 1a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm-6 4a6 6 0 1 1 12 0 6 6 0 0 1-12 0z" />
            <circle
                cx="17"
                cy="5"
                r="1.5"
            />
        </Svg>
    );
}
