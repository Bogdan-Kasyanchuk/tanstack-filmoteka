import { useState } from 'react';

import { Search } from '@/components/icons';
import IconLink from '@/components/ui/IconLink';
import { isPlainClick } from '@/lib/plainClick';
import { m } from '@/paraglide/messages';

import SearchDialog from './SearchDialog';

// Кнопка пошуку хедера (spec «Search popup»; D9): посилання на `/search`, яке
// після гідратації відкриває попап. Без JS, до гідратації і з Ctrl/Cmd лишається
// звичайним посиланням.
//
// Закритий попап не змонтований: тренди не запитуються, а кожне відкриття
// починається з порожнього поля. Фокус на кнопку повертає сам `<dialog>`.
export default function SearchTrigger() {
    const [ open, setOpen ] = useState(false);

    return (
        <>
            <IconLink
                to="/search"
                label={ m.a11y_search_open() }
                hasPopup="dialog"
                onClick={
                    event => {
                        if (isPlainClick(event)) {
                            event.preventDefault();
                            setOpen(true);
                        }
                    }
                }
            >
                <Search />
            </IconLink>
            { open ? (
                <SearchDialog
                    onClose={
                        () => {
                            setOpen(false);
                        }
                    }
                />
            ) : null }
        </>
    );
}
