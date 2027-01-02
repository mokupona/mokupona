import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GlyphPointer } from "./glyph-pointer";
import { SitelenProvider } from "./sprite";

const WIDTH = 1000;
const HEIGHT = 700;

const page = document.documentElement;
const shown = () => page.hasAttribute("data-glyph-pointer");
const pointer = () =>
  document.querySelector('use[href="#smp-alasa"]')?.closest("div");

function move(
  selector: string,
  init: PointerEventInit & { type?: string } = {},
) {
  const { type = "pointermove", ...rest } = init;
  document.querySelector(selector)!.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      pointerType: "mouse",
      clientX: 200,
      clientY: 100,
      movementX: 1,
      movementY: 1,
      ...rest,
    }),
  );
}

async function setup(enabled = true) {
  const view = render(
    <SitelenProvider>
      <p>dinner</p>
      <a href="/events">
        <b>events</b>
      </a>
      <button type="button" disabled>
        sold out
      </button>
      <input type="email" />
      <input type="checkbox" />
      <select />
      <div data-own-pointer="">
        <i>game</i>
      </div>
      <GlyphPointer enabled={enabled} />
    </SitelenProvider>,
  );
  // the sprite is in the page
  await waitFor(() => expect(document.querySelector("symbol")).not.toBeNull());
  return view;
}

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response('<svg><symbol id="smp-alasa"/></svg>')),
  );
  vi.spyOn(page, "clientWidth", "get").mockReturnValue(WIDTH);
  vi.spyOn(page, "clientHeight", "get").mockReturnValue(HEIGHT);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("GlyphPointer", () => {
  it("stands in for the cursor once the mouse moves, and follows it", async () => {
    await setup();
    expect(shown()).toBe(false);

    move("p");
    expect(shown()).toBe(true);
    expect(pointer()?.style.transform).toBe("translate3d(200px, 100px, 0)");
  });

  it("waits for a real move, not the one a browser makes up on load", async () => {
    await setup();
    move("p", { type: "pointerover", movementX: 0, movementY: 0 });
    expect(shown()).toBe(false);
  });

  it("goes when the mouse leaves the page, until it is back", async () => {
    await setup();
    move("p");
    page.dispatchEvent(new PointerEvent("pointerleave"));
    expect(shown()).toBe(false);

    move("p", { type: "pointerover", movementX: 0, movementY: 0 });
    expect(shown()).toBe(false);
    move("p");
    expect(shown()).toBe(true);
  });

  it.each([
    ["left", { clientX: -1 }],
    ["top", { clientY: -1 }],
    ["right, where the scrollbar is", { clientX: WIDTH }],
    ["bottom", { clientY: HEIGHT }],
  ])("goes past the %s border while a button is held", async (_, past) => {
    await setup();
    move("p");
    move("p", past);
    expect(shown()).toBe(false);
  });

  it("grows over what can be clicked", async () => {
    await setup();
    const big = () => pointer()?.hasAttribute("data-clickable");
    move("b");
    expect(big()).toBe(true);
    move("p");
    expect(big()).toBe(false);
    move("[type=checkbox]");
    expect(big()).toBe(true);
    move("button");
    expect(big()).toBe(false);
  });

  it.each(["[type=email]", "select", "i"])(
    "leaves %s to the system's cursor",
    async (selector) => {
      await setup();
      move("p");
      move(selector);
      expect(shown()).toBe(false);
    },
  );

  it.each(["dragstart", "contextmenu"])(
    "doesn't stay behind when the system takes the mouse (%s)",
    async (type) => {
      await setup();
      move("p");
      document
        .querySelector("a")!
        .dispatchEvent(new Event(type, { bubbles: true }));
      expect(shown()).toBe(false);
    },
  );

  it("goes away for touch", async () => {
    await setup();
    move("p");
    move("p", { type: "pointerdown", pointerType: "touch" });
    expect(shown()).toBe(false);
  });

  it("gives the cursor back when it is switched off", async () => {
    const view = await setup();
    move("p");
    view.rerender(
      <SitelenProvider>
        <p>admin</p>
        <GlyphPointer enabled={false} />
      </SitelenProvider>,
    );
    expect(shown()).toBe(false);
    move("p");
    expect(shown()).toBe(false);
  });
});
