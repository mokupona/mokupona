import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { themeCss } from "./theme-css";

// prettier may reflow the generated file
const normalize = (css: string) => css.toLowerCase().replace(/\s+/g, "");

describe("moku-pona.css", () => {
  it("matches the theme; run `npm run theme:build` when this fails", () => {
    const committed = readFileSync("app/theme/moku-pona.css", "utf8");

    expect(normalize(committed)).toBe(normalize(themeCss()));
  });
});
