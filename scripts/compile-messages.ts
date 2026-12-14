// Компіляція повідомлень без Vite (design.md, D10): `postinstall` і `yarn check`.
// Так tsc і ESLint на чистому checkout бачать `src/paraglide`, якого немає
// в git. Під час `yarn dev` і `yarn test:watch` компілює плагін.
//
//   yarn i18n:compile
import { compile } from '@inlang/paraglide-js';

import { paraglideOptions } from '../paraglide.options.ts';

await compile(paraglideOptions);
