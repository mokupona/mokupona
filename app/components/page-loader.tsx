import { useEffect, useState, type RefObject } from "react";
import { useLocation, useNavigation } from "react-router";

import { HandDrawnRule } from "~/components/hand-drawn";
import { useText } from "~/features/site-text/site-text-context";
import { Glyph, type GlyphWord } from "~/features/sitelen/sprite";
import { cn } from "~/lib/utils";

/** What the loader sets the table with while a page is on its way. */
const LOADER_GLYPHS: GlyphWord[] = ["moku", "seli", "pona"];

/** ms the finished stroke stays before it fades */
const FINISH_MS = 1100;

type Phase = "idle" | "running" | "done";

/**
 * Shown while the router fetches the next page, in two layers:
 *
 * - a crayon stroke drawn along the top of the window, on every navigation
 *   and form submit;
 * - if a page takes longer than a moment, three paper glyphs that pop up one
 *   after the other over the old page. The wait is a CSS delay, so a quick
 *   page never flashes them.
 *
 * Neither blocks a click, and nothing waits for them: the new page shows as
 * soon as it is there, and the animation finishes over it.
 */
export function PageLoader() {
  const t = useText();
  const navigation = useNavigation();
  const busy = navigation.state !== "idle";
  const [phase, setPhase] = useState<Phase>("idle");

  if (busy && phase !== "running") setPhase("running");
  if (!busy && phase === "running") setPhase("done");

  useEffect(() => {
    if (phase !== "done") return;
    const timer = setTimeout(() => setPhase("idle"), FINISH_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  // a submit keeps its form on screen; only a page change gets the glyphs
  const changingPage = busy && navigation.formMethod === undefined;

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-60"
      >
        <HandDrawnRule
          className={cn(
            "text-crayon block w-full",
            phase === "idle" && "opacity-0 [clip-path:inset(0_100%_0_0)]",
            phase === "running" &&
              "opacity-100 transition-[clip-path] duration-4000 ease-[cubic-bezier(.12,.6,.3,1)] [clip-path:inset(0_18%_0_0)]",
            phase === "done" &&
              "opacity-0 [clip-path:inset(0)] [transition:clip-path_600ms_ease-out,opacity_500ms_ease-in_600ms]",
          )}
        />
      </div>

      <div
        className={cn(
          "bg-paper/85 pointer-events-none fixed inset-0 z-30 flex items-center justify-center gap-3 transition-opacity ease-out",
          changingPage
            ? "opacity-100 delay-350 duration-500"
            : "opacity-0 duration-600",
        )}
      >
        {phase === "idle"
          ? null
          : LOADER_GLYPHS.map((word, index) => (
              <span
                key={word}
                className="animate-glyph-loop"
                style={{ "--i": index } as React.CSSProperties}
              >
                <Glyph
                  word={word}
                  animate={false}
                  className="size-20 md:size-28"
                />
              </span>
            ))}
      </div>

      <span role="status" className="sr-only">
        {changingPage ? t("site.a11y.loading") : null}
      </span>
    </>
  );
}

/**
 * Lets each new page settle onto the table: a slow rise and fade when the
 * path changes. Moves inside the admin area are left to its own pages, so
 * its menu holds still.
 */
export function usePageArrival(ref: RefObject<HTMLElement | null>) {
  const { pathname } = useLocation();
  const area = pathname.startsWith("/admin") ? "/admin" : pathname;

  useEffect(() => {
    const page = ref.current;
    if (!page?.animate) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animation = page.animate(
      reduced.matches
        ? { opacity: [0, 1] }
        : { opacity: [0, 1], translate: ["0 1.25rem", "0 0"] },
      reduced.matches
        ? { duration: 200 }
        : { duration: 800, easing: "cubic-bezier(.24, 1, .4, 1)" },
    );
    return () => animation.cancel();
  }, [area, ref]);
}
