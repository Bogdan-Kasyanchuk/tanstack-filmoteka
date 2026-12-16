import cn from '@/lib/cn';

// Довжина кола r = 22 у системі 52 × 52 (дошка: кільце 44, штрих 5).
const RADIUS = 22;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type Props = {
    // 0–10
    score: number,
    // відформатована оцінка — у центрі кільця
    label: string
};

// Кільце User score (spec «Details statistics»; page-movie-tv-details, D9):
// доріжка `white/12` на темному колі, дуга лампою — `score / 10` довжини кола,
// від 12-ї години. Число — всередині. Декоративне коло прихована від
// допоміжних технологій; число — текст.
export default function ScoreRing(props: Props) {
    const filled = Math.min(Math.max(props.score, 0), 10) / 10 * CIRCUMFERENCE;

    return (
        <span className="relative flex size-11 shrink-0 items-center justify-center">
            <svg
                viewBox="0 0 52 52"
                aria-hidden="true"
                focusable="false"
                className="absolute inset-0 size-full -rotate-90"
            >
                <circle
                    cx="26"
                    cy="26"
                    r={ RADIUS }
                    strokeWidth="5"
                    className="fill-bg/60 stroke-white/12"
                />
                <circle
                    cx="26"
                    cy="26"
                    r={ RADIUS }
                    fill="none"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={ `${ filled.toFixed(1) } ${ CIRCUMFERENCE.toFixed(1) }` }
                    className="stroke-lamp"
                />
            </svg>
            <span
                className={
                    cn([
                        'relative text-12 font-bold',
                        'md:text-14'
                    ])
                }
            >
                { props.label }
            </span>
        </span>
    );
}
