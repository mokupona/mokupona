import { useEffect, useRef, type CSSProperties } from "react";

import { useSitelenReady } from "./sprite";

/** px; the glyph's size over something to click, at rest it is a bit smaller */
const SIZE = 64;
/** where the arrow's tip sits in the symbol (viewBox units, +8 offset) */
const TIP = { x: (99 / 116) * SIZE, y: (55 / 116) * SIZE };
/** degrees; the drawn arrow points right, a mouse pointer up and to the left */
const TURN = -125;

/** On <html> while the glyph stands in for the cursor; see tailwind.css. */
const ATTRIBUTE = "data-glyph-pointer";

/**
 * Over these the system's own cursor comes back: the I-beam in text fields,
 * the arrow on menus the system draws over the page, and frames, which keep
 * the mouse's moves to themselves. `data-own-pointer` is for a part of the
 * page that draws its own.
 */
const SYSTEM_CURSOR = [
  "input:not([type=checkbox], [type=radio], [type=file], [type=submit])",
  "textarea, select, iframe, [contenteditable], [data-own-pointer]",
].join(", ");

const CLICKABLE = "a, button:enabled, [role=button], summary, label, input";

/**
 * The mouse pointer on the public pages: the torn-paper alasa glyph, a bow
 * whose arrow's tip is the spot that clicks. It grows over anything
 * clickable, the glyph wall's doors included.
 *
 * The glyph shows exactly while the cursor is hidden, as one attribute on
 * <html> does both, so there is never a second pointer or none. Until the
 * mouse moves, for touch and pen, and as soon as the mouse leaves the page,
 * the glyph is gone.
 */
export function GlyphPointer({ enabled }: { enabled: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const active = useSitelenReady() && enabled;

  useEffect(() => {
    const pointer = ref.current;
    if (!active || !pointer) return;
    // high-contrast mode: people there count on the system's cursor
    if (window.matchMedia("(forced-colors: active)").matches) return;

    const page = document.documentElement;
    // whether the mouse is known to be over the page
    let here = false;
    const hide = () => page.removeAttribute(ATTRIBUTE);
    const leave = () => {
      here = false;
      hide();
    };

    const follow = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") {
        leave();
        return;
      }
      // browsers make up a move of their own once a page has loaded, also for
      // a mouse that is somewhere else: wait for one that went somewhere
      here ||= e.movementX !== 0 || e.movementY !== 0;
      if (!here) return;

      const target = e.target instanceof Element ? e.target : null;
      if (!isOnPage(e) || target?.closest(SYSTEM_CURSOR)) {
        hide();
        return;
      }
      pointer.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      pointer.toggleAttribute("data-clickable", !!target?.closest(CLICKABLE));
      page.setAttribute(ATTRIBUTE, "");
    };

    const listening = new AbortController();
    const options = { passive: true, signal: listening.signal };
    window.addEventListener("pointermove", follow, options);
    // the page can also move under a mouse that holds still
    window.addEventListener("pointerover", follow, options);
    window.addEventListener("pointerdown", follow, options);
    page.addEventListener("pointerleave", leave, options);
    // the system takes over the mouse and the page hears no more of it
    window.addEventListener("dragstart", leave, options);
    window.addEventListener("contextmenu", leave, options);
    return () => {
      listening.abort();
      hide();
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="group art-warm pointer-events-none invisible fixed top-0 left-0 z-2147483647 will-change-transform in-data-glyph-pointer:visible print:hidden"
    >
      <svg
        viewBox="-8 -8 116 116"
        className="absolute scale-75 drop-shadow-sm transition-[scale] duration-200 ease-out group-data-clickable:scale-100 in-data-glyph-door:scale-100"
        style={
          {
            width: SIZE,
            height: SIZE,
            left: -TIP.x,
            top: -TIP.y,
            transformOrigin: `${TIP.x}px ${TIP.y}px`,
            rotate: `${TURN}deg`,
            // a paper edge all round, so the arrow also shows on plum buttons
            stroke: "var(--smp-rim)",
            strokeWidth: 4,
            strokeLinejoin: "round",
            paintOrder: "stroke",
            // the symbol's own shadow would turn with it and fall upwards
            "--smp-shadow": "transparent",
          } as CSSProperties
        }
      >
        <use href="#smp-alasa" />
      </svg>
    </div>
  );
}

/**
 * Whether the mouse is on the page itself. While a button is held down the
 * moves keep coming from outside the window, and those over the scrollbar
 * always do; clientWidth and clientHeight leave the scrollbar out.
 */
function isOnPage({ clientX: x, clientY: y }: PointerEvent) {
  const { clientWidth, clientHeight } = document.documentElement;
  return x >= 0 && y >= 0 && x < clientWidth && y < clientHeight;
}
