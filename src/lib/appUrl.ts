import { createServerFn } from '@tanstack/react-start';

import { env } from '@/env.server';

export const getAppUrl = createServerFn().handler(() => env.APP_URL);