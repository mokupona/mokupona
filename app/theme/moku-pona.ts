import { defineTheme } from "@astryxdesign/core/theme";

/**
 * The moku pona theme for Astryx, Meta's open source design system
 * (https://github.com/facebook/astryx). This file is the source of the site's
 * design tokens: `npm run theme:build` compiles it to `moku-pona.css`, which
 * app/tailwind.css maps onto the Tailwind utilities. The app never imports
 * this file, so Astryx itself isn't part of what visitors download.
 *
 * "Cut paper on a dinner table": the colours of the hand-drawn wordmark and
 * the paper glyphs, used as flat fields instead of tints. The site draws one
 * colour mode, so the light and dark halves of every token are the same.
 *
 * Contrast is noted against the surface a colour sits on; keep it if you
 * retune. Teal and sage are fills only, never text on paper.
 */
const both = (value: string): [string, string] => [value, value];

const PAPER = "#FAF6F8";
const CARD = "#FFFFFF";
const INK = "#614466"; // 7.76:1 on paper
const INK_STRONG = "#3D2A40"; // 12.1:1 on paper
const CRAYON = "#680556"; // sampled from the wordmark, 11.2:1 on paper
const SAGE = "#9FCBAD";
const TEAL_DEEP = "#356671"; // 5.96:1 on paper
const DANGER = "#A71D31";

export const mokuPonaTheme = defineTheme({
  name: "moku-pona",
  typography: {
    scale: { base: 16, ratio: 1.25 },
    body: {
      family: "Figtree",
      fallbacks: "ui-sans-serif, system-ui, sans-serif",
    },
    heading: {
      family: "Gabarito",
      fallbacks: "ui-sans-serif, system-ui, sans-serif",
      weight: "semibold",
    },
  },
  // soft corners by role: inner 6, control 12, container 18 (page is set below)
  radius: { base: 4, multiplier: 1.5 },
  // the slowest tempo Astryx offers: nothing on this site is in a hurry
  motion: { tempo: 1.5, character: "expressive" },
  tokens: {
    "--color-background-body": both(PAPER),
    "--color-background-surface": both(CARD),
    "--color-background-card": both(CARD),
    "--color-background-popover": both(CARD),
    "--color-background-muted": both("#F1E9EF"),
    "--color-text-primary": both(INK_STRONG),
    "--color-text-secondary": both(INK),
    "--color-text-accent": both(CRAYON),
    "--color-accent": both(CRAYON),
    "--color-on-accent": both(PAPER),
    "--color-accent-muted": both("#F0DFEC"),
    "--color-border": both("#E3D7E1"),
    "--color-border-emphasized": both("#C5B2C4"),
    // the edge of fields and checkboxes: 3.4:1 on white
    "--color-border-control": both("#94799A"),
    "--color-success": both(TEAL_DEEP),
    "--color-success-muted": both(SAGE),
    "--color-error": both(DANGER),
    "--color-error-muted": both("#F8E1E4"),
    "--color-text-error": both(DANGER),
    "--radius-page": "28px",
    // shadows are plum, like everything else that is dark here
    "--shadow-low":
      "0 1px 2px rgb(61 42 64 / 0.06), 0 2px 10px rgb(61 42 64 / 0.07)",
    "--shadow-med":
      "0 2px 4px rgb(61 42 64 / 0.07), 0 6px 20px rgb(61 42 64 / 0.1)",
    "--shadow-high":
      "0 4px 8px rgb(61 42 64 / 0.08), 0 16px 48px rgb(61 42 64 / 0.18)",
  },
});
