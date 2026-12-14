import { Play } from '@/components/icons';

// Знак і назва «Filmoteka» (хедер — посилання, футер — текст). Назва не
// перекладається: це ім'я застосунку, як на дошках обома мовами.
export default function Logo() {
    return (
        <>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-8 bg-lamp text-lamp-ink">
                <Play />
            </span>
            Filmoteka
        </>
    );
}

export const LOGO_TEXT = 'flex items-center gap-2 text-24 font-bold tracking-tight text-white';
