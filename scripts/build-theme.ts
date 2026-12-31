/**
 * Compiles app/theme/moku-pona.ts, the site's Astryx theme, to plain CSS
 * custom properties. Run it with `npm run theme:build` after editing the
 * theme, and commit both files; a unit test fails when they drift apart.
 *
 * Astryx's own `theme build` scopes the tokens with `@scope`, which Safari
 * before 17.4 and Firefox before 128 drop, leaving a page with no colours at
 * all. This writes the same resolved tokens on `:root`, and only the ones the
 * site maps in app/tailwind.css.
 */
import { writeFile } from "node:fs/promises";

import { themeCss } from "../app/theme/theme-css";

await writeFile(
  new URL("../app/theme/moku-pona.css", import.meta.url),
  themeCss(),
);
