import { useEffect, useEffectEvent, useId, useRef } from 'react';

import { Close, Search } from '@/components/icons';
import { m } from '@/paraglide/messages';
import { localizeHref } from '@/paraglide/runtime';
import type { SearchType } from '@/tmdb/search';

type Props = {
    // id форми: перемикач Adult стоїть поза нею і прив'язується атрибутом `form`.
    formId: string,
    value: string,
    type: SearchType,
    // «Type at least 3 characters» під полем: коли саме — вирішує власник.
    hint: boolean,
    onChange: (text: string) => void,
    // Enter; перехід браузера вже скасовано.
    onSubmit: () => void,
    onClear: () => void,
    onBlur?: () => void
};

// Поле пошуку (D5; дошки Search, SearchPopover…): 40, р12, рамка лампи. Одне для
// сторінки й попапа; текст — у власника.
//
// - Справжня GET-форма: без JS Enter сам відкриває `/search` мовою сторінки.
//   Тип — прихованим полем (без значення за замовчуванням в адресі).
// - Без `required`/`minlength`: підказка браузера дублювала б нашу й була б
//   його мовою, а не мовою сторінки.
// - `type="text"`, а не `search`: у Chromium Esc у непорожньому `search` чистить
//   поле замість закрити діалог, а WebKit малює власний хрестик.
// - Підказка не займає місця (`absolute`), щоб фільтри під полем не стрибали;
//   відступ 4 — обводка фокуса (2 + 2) її не зрізає.
export default function SearchField(props: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const inputId = useId();
    const hintId = useId();

    // Текст, набраний до гідратації: React лишає його в полі, але не повідомляє —
    // власник вважав би поле порожнім, і запит не пішов би.
    const adoptTypedText = useEffectEvent(() => {
        const text = inputRef.current?.value ?? '';

        if (text !== props.value) {
            props.onChange(text);
        }
    });

    useEffect(() => {
        adoptTypedText();
    }, []);

    return (
        <form
            id={ props.formId }
            role="search"
            method="get"
            action={ localizeHref('/search') }
            className="relative flex items-center"
            onSubmit={
                event => {
                    event.preventDefault();
                    props.onSubmit();
                }
            }
        >
            <label
                htmlFor={ inputId }
                className="sr-only"
            >
                { m.a11y_search_open() }
            </label>
            <Search className="pointer-events-none absolute left-3 text-muted" />
            <input
                ref={ inputRef }
                id={ inputId }
                type="text"
                name="query"
                value={ props.value }
                placeholder={ m.placeholder_search() }
                autoComplete="off"
                enterKeyHint="search"
                aria-describedby={ props.hint ? hintId : undefined }
                className="h-10 w-full min-w-0 rounded-12 border border-lamp bg-surface px-10 text-16 font-bold text-white placeholder:text-muted"
                onChange={
                    event => {
                        props.onChange(event.target.value);
                    }
                }
                onBlur={ props.onBlur }
            />
            { props.type === 'multi' ? null : (
                <input
                    type="hidden"
                    name="type"
                    value={ props.type }
                />
            ) }
            { props.value === '' ? null : (
                <button
                    type="button"
                    aria-label={ m.a11y_clear_search() }
                    className="absolute right-0 flex size-10 items-center justify-center rounded-12 text-muted transition hover:text-white"
                    // Натиск не забирає фокус із поля (D4): blur відправив би
                    // запит, який зараз стирають.
                    onMouseDown={
                        event => {
                            event.preventDefault();
                        }
                    }
                    onClick={
                        () => {
                            props.onClear();
                            // Натиснута з клавіатури кнопка зникне разом із фокусом.
                            inputRef.current?.focus();
                        }
                    }
                >
                    <Close />
                </button>
            ) }
            { props.hint ? (
                <p
                    id={ hintId }
                    className="absolute top-full left-0 mt-1 text-10 leading-3.5 font-medium text-muted opacity-70"
                >
                    { m.label_search_min_length() }
                </p>
            ) : null }
        </form>
    );
}
