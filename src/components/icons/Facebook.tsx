import Svg, { type IconProps } from './Svg';

export default function Facebook(props: IconProps) {
    return (
        <Svg
            { ...props }
            defaultSize={ 20 }
            viewBox="0 0 28 28"
            filled
        >
            <path d="M28 14C28 6.268 21.732 0 14 0S0 6.268 0 14c0 6.565 4.52 12.075 10.618 13.588v-9.31H7.731V14h2.887v-1.844c0-4.765 2.157-6.973 6.835-6.973.887 0 2.418.174 3.044.348v3.878c-.33-.035-.904-.052-1.617-.052-2.296 0-3.183.87-3.183 3.13V14h4.573l-.786 4.278h-3.787v9.62C22.629 27.06 28 21.158 28 14z" />
        </Svg>
    );
}
