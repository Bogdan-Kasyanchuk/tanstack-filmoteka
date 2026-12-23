type PageChange = {
    // Шлях до переходу; `undefined` — перше завантаження документа.
    from: string | undefined,
    to: string,
    titleChanged: boolean,
    dialogOpen: boolean,
    // Сторінка оголошує свої зміни сама (`role="status"` у `main`: пошук).
    announcesItself: boolean
};

type Response = {
    focusTop: boolean,
    announce: boolean
};

// Що робити після переходу в браузері (polish-a11y-perf, D4; spec app-shell
// «Page change is announced»). Нова сторінка — фокус на початок і її заголовок;
// інші параметри тієї самої — лише заголовок. Модалка сама бере фокус і має своє
// ім'я, тож з нею — нічого.
export function pageChangeResponse(change: PageChange): Response {
    if (change.from === undefined || change.dialogOpen) {
        return { focusTop: false, announce: false };
    }

    if (change.from !== change.to) {
        return { focusTop: true, announce: true };
    }

    return { focusTop: false, announce: change.titleChanged && !change.announcesItself };
}
