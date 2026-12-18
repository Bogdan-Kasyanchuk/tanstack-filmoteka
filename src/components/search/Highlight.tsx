import { highlightParts } from './highlightParts';

type Props = {
    text: string,
    query: string
};

// Назва з виділеним збігом (D8). Між частинами немає пробілів, тож доступне
// ім'я — та сама назва, а HTML з рядків не збирається.
export default function Highlight(props: Props) {
    return highlightParts(props.text, props.query).map((part, index) => (
        part.match ? (
            <mark
                key={ index }
                className="bg-transparent text-lamp"
            >
                { part.text }
            </mark>
        ) : part.text
    ));
}
