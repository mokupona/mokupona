import { useEffect, useRef, type CSSProperties } from "react";
import type { LinksFunction } from "react-router";
import {
  data,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useMatches,
} from "react-router";

import type { Route } from "./+types/root";
import { Footer } from "./components/footer";
import { PageLoader, usePageArrival } from "./components/page-loader";
import { RouteErrorContent } from "./components/route-error-content";
import { SiteNav } from "./components/site-nav";
import { StagingBanner } from "./components/staging-banner";
import { Toaster } from "./components/ui/sonner";
import { CookieNotice } from "./features/cookies/cookie-notice";
import { GlyphPointer } from "./features/sitelen/glyph-pointer";
import { SitelenBackdrop } from "./features/sitelen/sitelen-backdrop";
import { SitelenProvider } from "./features/sitelen/sprite";
import { StatsTracker } from "./features/stats/stats-tracker";
import { useToast } from "./hooks/useToast";
import { combineHeaders, getDomainUrl } from "./shared/http.server";
import { isStagingSite } from "./shared/site-environment.server";
import { getToast } from "./utils/toast.server";

import {
  optionalUserContext,
  requestLoggerMiddleware,
  resolveOptionalUserMiddleware,
} from "~/features/auth/middleware.server";
import { getCateringSettings } from "~/features/catering/catering.server";
import { hasSeenCookieNotice } from "~/features/cookies/cookie-notice.server";
import { getHoneypotInputProps } from "~/features/forms/honeypot.server";
import { SiteTextProvider } from "~/features/site-text/site-text-context";
import { getSiteTextOverrides } from "~/features/site-text/site-text.server";
import { statsTrackingFor } from "~/features/stats/stats.server";
import stylesheet from "~/tailwind.css?url";

export const links: LinksFunction = () => [
  // the two faces on every first screen
  ...["gabarito", "figtree"].map((font) => ({
    rel: "preload" as const,
    as: "font" as const,
    type: "font/woff2",
    href: `/fonts/${font}-latin-wght-normal.woff2`,
    crossOrigin: "anonymous" as const,
  })),
  { rel: "stylesheet", href: stylesheet },
  { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
  {
    rel: "icon",
    type: "image/png",
    sizes: "32x32",
    href: "/favicon-32x32.png",
  },
  {
    rel: "icon",
    type: "image/png",
    sizes: "16x16",
    href: "/favicon-16x16.png",
  },
  { rel: "manifest", href: "/site.webmanifest" },
];

export const middleware: Route.MiddlewareFunction[] = [
  requestLoggerMiddleware,
  resolveOptionalUserMiddleware,
];

export const loader = async ({ request, context }: Route.LoaderArgs) => {
  const domainUrl = getDomainUrl(request);
  const user = await context.get(optionalUserContext)();
  const [{ toast, headers }, siteText, stats, catering, cookieNoticeSeen] =
    await Promise.all([
      getToast(request),
      // only the admin's edits travel; the defaults ship with the code
      getSiteTextOverrides(),
      // also marks the browser the moment a moderator or admin is seen in it
      statsTrackingFor(request, user),
      getCateringSettings(),
      hasSeenCookieNotice(request),
    ]);
  const allowIndexing = process.env.ALLOW_INDEXING !== "false";
  const cypressSupport = process.env.CYPRESS_SUPPORT === "true";
  const imageProvider: "local" | "cloudinary" =
    process.env.IMAGE_PROVIDER === "cloudinary" ? "cloudinary" : "local";
  return data(
    {
      user,
      toast,
      domainUrl,
      allowIndexing,
      cypressSupport,
      imageProvider,
      cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME ?? null,
      honeypot: getHoneypotInputProps(),
      siteText,
      // links to the catering page only show while it's switched on
      cateringEnabled: catering.page,
      trackStats: !stats.excluded,
      // Cypress runs without the notice, which would float over what a test
      // wants to click
      showCookieNotice: !cookieNoticeSeen && !cypressSupport,
      isStaging: isStagingSite(),
    },
    {
      headers: combineHeaders(
        headers,
        stats.markBrowser ? { "Set-Cookie": stats.markBrowser } : null,
      ),
    },
  );
};

/**
 * Marks <html> with data-cy-hydrated once React has hydrated the page, so
 * Cypress's visitAndCheck waits for exactly that instead of a fixed pause.
 * Only when the server runs with CYPRESS_SUPPORT=true.
 */
function useCypressHydratedMark(enabled: boolean) {
  useEffect(() => {
    if (enabled) document.documentElement.dataset.cyHydrated = "";
  }, [enabled]);
}

export default function App({ loaderData }: Route.ComponentProps) {
  const { allowIndexing, cypressSupport, isStaging } = loaderData;
  useCypressHydratedMark(cypressSupport);

  return (
    <html
      lang="en"
      className="h-full scroll-smooth"
      // the height of StagingBanner, see --top-bar in tailwind.css
      style={
        isStaging ? ({ "--top-bar": "2.25rem" } as CSSProperties) : undefined
      }
    >
      <head>
        {cypressSupport ? (
          <script data-cy-bootstrap suppressHydrationWarning>
            {/* eslint-disable-next-line site-text/no-hardcoded-text -- script body, not copy */}
            {"/* placeholder */"}
          </script>
        ) : null}
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        {allowIndexing ? null : (
          <meta name="robots" content="noindex, nofollow" />
        )}
        <Meta />
        <Links />
      </head>
      <body className="h-full scheme-light">
        <SiteTextProvider overrides={loaderData.siteText}>
          <Document toast={loaderData.toast} isStaging={isStaging} />
          {loaderData.showCookieNotice ? <CookieNotice /> : null}
        </SiteTextProvider>
        <StatsTracker track={loaderData.trackStats} />
        <ScrollRestoration />
        <Scripts />
        <Toaster />
      </body>
    </html>
  );
}

function Document({
  toast,
  isStaging,
}: {
  toast: Route.ComponentProps["loaderData"]["toast"];
  isStaging: boolean;
}) {
  useToast(toast);

  const pageRef = useRef<HTMLDivElement>(null);
  usePageArrival(pageRef);

  const handles = useMatches().map(
    (match) => (match.handle ?? {}) as RouteHandle,
  );
  const has = (flag: keyof RouteHandle) => handles.some((h) => h[flag]);

  return (
    // The paper background lives here as well as on body. The glyph wall is a
    // fixed layer rendered first, and nav, content and footer are positioned
    // so they paint over it — no negative z-index, which iOS Safari renders
    // unreliably.
    <SitelenProvider>
      <div className="bg-background isolate flex min-h-full flex-col">
        {has("glyphWall") ? <SitelenBackdrop /> : null}
        <PageLoader />
        {isStaging ? <StagingBanner /> : null}
        <SiteNav
          hideAtTop={has("hideHeaderAtTop")}
          sticky={!has("adminChrome")}
        />
        <div ref={pageRef} className="relative flex grow flex-col">
          <Outlet />
        </div>
        <Footer compact={has("adminChrome")} />
      </div>
      {/* the admin area is a tool: it keeps the plain cursor */}
      <GlyphPointer enabled={!has("adminChrome")} />
    </SitelenProvider>
  );
}

/** What a route module may put in its `handle` export for the root layout. */
export type RouteHandle = {
  /** the wall of paper glyphs behind the page (the landing page's opening) */
  glyphWall?: boolean;
  /** start with no header and slide it in on scroll (see SiteNav) */
  hideHeaderAtTop?: boolean;
  /**
   * for the admin area: the header scrolls away, leaving the top of the
   * window to the admin menu, and the footer is a single line
   */
  adminChrome?: boolean;
};

/** Only when the root itself fails: there is no header, footer or data. */
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return (
    <html lang="en" className="h-full">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="h-full scheme-light">
        <SitelenProvider>
          <main className="flex min-h-full flex-col p-3 md:p-4">
            <RouteErrorContent error={error} />
          </main>
        </SitelenProvider>
        <Scripts />
      </body>
    </html>
  );
}
