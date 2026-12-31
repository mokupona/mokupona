import { fireEvent, render, screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CookieNotice } from "./cookie-notice";

const renderNotice = () => {
  const Stub = createRoutesStub([{ path: "/", Component: CookieNotice }]);
  return render(<Stub />);
};

describe("cookie notice", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("only informs: one button to put it away and a link to read more", () => {
    renderNotice();

    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "privacy policy" }),
    ).toHaveAttribute("href", "/privacy");
  });

  it("goes away on got it and has the server remember", () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null));
    vi.stubGlobal("fetch", fetchMock);
    renderNotice();

    fireEvent.click(screen.getByRole("button", { name: "got it" }));

    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/cookie-notice", {
      method: "POST",
    });
  });
});
