import Svg, { type IconProps } from './Svg';

export default function Wikidata(props: IconProps) {
    return (
        <Svg
            { ...props }
            defaultSize={ 26 }
            viewBox="0 0 810 500"
            filled
        >
            <path d="M0 0h30v500H0zM60 0h90v500H60zM180 0h90v500h-90zM300 0h30v500h-30zM360 0h30v500h-30zM720 0h30v500h-30zM780 0h30v500h-30zM420 0h90v500h-90zM540 0h30v500h-30zM600 0h90v500h-90z" />
        </Svg>
    );
}
