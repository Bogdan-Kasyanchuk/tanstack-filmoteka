import { cacheFor } from './cache.server';
import { fetchTmdb } from './fetch.server';
import type { PersonInput } from './person';
import { PERSON_APPEND, type Person, person } from './schemas/person';

// Людина, фільмографія, фото й соцмережі — одним запитом.
// Фото профілю мовою не фільтруються, include_image_language не потрібен.
export async function loadPerson(input: PersonInput): Promise<Person> {
    const result = await fetchTmdb(`person/${ input.id }`, {
        schema: person(input.locale),
        locale: input.locale,
        params: { append_to_response: PERSON_APPEND }
    });

    cacheFor('details');

    return result;
}
