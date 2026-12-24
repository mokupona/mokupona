import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { cn } from "~/lib/utils";

const SPRITE_URL = "/sitelen/sprite.svg";
/** the light paper patterns the sprite's symbols cycle through */
const LIGHT_PATTERNS = 4;
const TEXTURE_UNITS = 64;

const SitelenReadyContext = createContext(false);

/** Whether the glyph sprite is in the page, so `#smp-<word>` can be used. */
export function useSitelenReady() {
  return useContext(SitelenReadyContext);
}

/**
 * Puts the glyph sprite and its paper textures into the page once, for the
 * landing page's wall, the glyphs in headers and menus, and the page loader.
 */
export function SitelenProvider({ children }: { children: ReactNode }) {
  const sprite = useSprite(SPRITE_URL);

  return (
    <SitelenReadyContext value={sprite !== null}>
      <PaperPatterns />
      {sprite ? (
        // Kept in the DOM but out of sight: patterns and symbols inside a
        // display:none subtree don't render in every browser.
        <div
          aria-hidden="true"
          className="absolute size-0 overflow-hidden"
          dangerouslySetInnerHTML={{ __html: sprite }}
        />
      ) : null}
      {children}
    </SitelenReadyContext>
  );
}

/** The toki pona words used as single glyphs; the sprite holds more. */
export type GlyphWord =
  | "ilo"
  | "jan"
  | "kala"
  | "kasi"
  | "kili"
  | "kulupu"
  | "lipu"
  | "lukin"
  | "moku"
  | "mun"
  | "musi"
  | "nasa"
  | "olin"
  | "open"
  | "pan"
  | "pilin"
  | "poki"
  | "pona"
  | "seli"
  | "sitelen"
  | "soko"
  | "sona"
  | "suno"
  | "tawa"
  | "telo"
  | "tenpo"
  | "toki"
  | "tomo"
  | "uta"
  | "waso";

/**
 * One cut-paper toki pona glyph. Decoration: it says nothing to a screen
 * reader, and it pops in once the sprite has arrived. Size it with a
 * `size-*` utility.
 */
export function Glyph({
  word,
  className,
  delay = 0,
  animate = true,
}: {
  word: GlyphWord;
  className?: string;
  /** ms to wait before popping in, to stagger a group */
  delay?: number;
  /** false for a caller that brings its own animation */
  animate?: boolean;
}) {
  const ready = useSitelenReady();

  return (
    <span aria-hidden="true" className={cn("art-warm block", className)}>
      {ready ? (
        <svg
          viewBox="-8 -8 116 116"
          className={cn("size-full", animate && "animate-glyph-in")}
          // slower than the arcade's pops: here a glyph arrives, it doesn't
          // keep time
          style={
            animate
              ? { animationDelay: `${delay}ms`, animationDuration: "900ms" }
              : undefined
          }
        >
          <use href={`#smp-${word}`} />
        </svg>
      ) : null}
    </span>
  );
}

/**
 * The paper textures, defined once for the whole page. The sprite's symbols
 * fill with url(#smp-paper-l0..3) and url(#smp-paper-d); the light pattern
 * comes in a few offsets so neighbouring glyphs don't show the same patch.
 */
export function PaperPatterns() {
  const t = TEXTURE_UNITS;
  return (
    <svg className="absolute size-0" aria-hidden="true">
      <defs>
        {Array.from({ length: LIGHT_PATTERNS }, (_, i) => (
          <pattern
            key={i}
            id={`smp-paper-l${i}`}
            patternUnits="userSpaceOnUse"
            width={t}
            height={t}
            patternTransform={`translate(${(i * 23) % t} ${(i * 41) % t}) rotate(${i * 90})`}
          >
            <image href="/sitelen/paper-light.jpg" width={t} height={t} />
          </pattern>
        ))}
        <pattern
          id="smp-paper-d"
          patternUnits="userSpaceOnUse"
          width={t}
          height={t}
        >
          <image href="/sitelen/paper-dark.jpg" width={t} height={t} />
        </pattern>
      </defs>
    </svg>
  );
}

export function useSprite(url: string) {
  const [sprite, setSprite] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    fetch(url)
      .then((res) => (res.ok ? res.text() : null))
      .then((text) => {
        if (live && text) setSprite(text);
      })
      // decoration only: without the sprite the backdrop just stays empty
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [url]);
  return sprite;
}
