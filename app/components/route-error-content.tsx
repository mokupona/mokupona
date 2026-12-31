import { isRouteErrorResponse, Link } from "react-router";

import { SecondaryCTA } from "~/components/section";
import { buttonVariants } from "~/components/ui/button";
import { useText } from "~/features/site-text/site-text-context";
import { Glyph } from "~/features/sitelen/sprite";

export function RouteErrorContent({ error }: { error: unknown }) {
  const t = useText();
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundContent />;
  }

  let heading = t("site.error.unknownHeading");
  let message: string | null = null;

  if (isRouteErrorResponse(error) && error.status === 403) {
    heading = t("site.error.forbiddenHeading");
    message = t("site.error.forbiddenMessage") || null;
  } else if (isRouteErrorResponse(error)) {
    heading = t("site.error.statusHeading", {
      status: error.status,
      statusText: error.statusText,
    });
    message = error.data;
  } else if (error instanceof Error) {
    heading = t("site.error.heading");
    message = error.message;
  }

  return (
    <div className="mx-auto flex max-w-xl grow flex-col items-center justify-center gap-3 px-5 py-20 text-center">
      {/* nasa: strange, silly, not quite right */}
      <Glyph word="nasa" className="size-32 md:size-40" />
      <h1 className="text-4xl leading-[1.05] tracking-tight md:text-5xl">
        {heading}
      </h1>
      {message != null ? (
        <p className="text-muted-foreground text-lg">{message}</p>
      ) : null}
    </div>
  );
}

/** nasa (strange, silly) stands in for the zero, with two ways out below. */
function NotFoundContent() {
  const t = useText();
  const message = t("site.error.notFoundMessage");

  return (
    <div className="tone-blush rounded-page flex grow flex-col items-center gap-4 px-6 py-12 text-center md:gap-5 md:py-20">
      <div
        aria-hidden="true"
        className="font-heading text-primary flex items-center text-[7rem] leading-none font-semibold md:text-[12rem]"
      >
        <span className="-rotate-6">4</span>
        <Glyph
          word="nasa"
          className="-ml-1 size-28 rotate-3 md:-ml-5 md:size-48"
        />
        <span className="rotate-6">4</span>
      </div>
      <h1 className="text-4xl leading-[1.05] tracking-tight md:text-6xl">
        {t("site.error.notFoundHeading")}
      </h1>
      {message ? (
        <p className="text-muted-foreground max-w-lg text-lg whitespace-pre-line md:text-xl">
          {message}
        </p>
      ) : null}
      <div className="mt-3 flex flex-col items-center gap-5 sm:flex-row sm:gap-7">
        <Link
          to="/events"
          className={buttonVariants({ variant: "paper-round", size: "lg" })}
        >
          {t("site.error.notFoundEvents")}
        </Link>
        <SecondaryCTA to="/">{t("site.error.notFoundHome")}</SecondaryCTA>
      </div>
    </div>
  );
}
