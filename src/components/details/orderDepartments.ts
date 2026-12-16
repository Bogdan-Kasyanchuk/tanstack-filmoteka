import type { CrewDepartment } from '@/tmdb/schemas/details';

// Відділи, що йдуть першими (spec «Cast and crew»), — у цьому порядку.
const LEADING = [ 'Directing', 'Writing', 'Production' ];

// Crew сторінки деталей (page-movie-tv-details, D10): спершу Directing,
// Writing, Production (якщо є), решта — як прийшла з даних (за кількістю
// людей, `groupCrew`). Стабільне сортування лишає порядок решти як є.
export function orderDepartments(crew: readonly CrewDepartment[]): CrewDepartment[] {
    const rank = (department: CrewDepartment) => {
        const index = LEADING.indexOf(department.department);

        return index === -1 ? LEADING.length : index;
    };

    return [ ...crew ].sort((a, b) => rank(a) - rank(b));
}
