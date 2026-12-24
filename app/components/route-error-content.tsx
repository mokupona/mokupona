import { isRouteErrorResponse } from "react-router";

import { useText } from "~/features/site-text/site-text-context";
import { Glyph } from "~/features/sitelen/sprite";

export function RouteErrorContent({ error }: { error: unknown }) {
  const t = useText();
  let heading = t("site.error.unknownHeading");
  let message: string | null = null;

  if (isRouteErrorResponse(error) && error.status === 404) {
    heading = t("site.error.notFoundHeading");
    message = t("site.error.notFoundMessage") || null;
  } else if (isRouteErrorResponse(error) && error.status === 403) {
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
