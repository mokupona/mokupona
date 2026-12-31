import { useState } from "react";
import { Link } from "react-router";

import { Button, buttonVariants } from "~/components/ui/button";
import { useText } from "~/features/site-text/site-text-context";

/**
 * Says that the site only sets technical cookies. There is nothing to accept
 * or decline, because nothing else is set (CLAUDE.md, "Cookies and personal
 * data"): "got it" only puts the notice away, for a year.
 */
export function CookieNotice() {
  const t = useText();
  const [open, setOpen] = useState(true);

  if (!open) return null;

  function acknowledge() {
    setOpen(false);
    // if this fails the notice is simply back on the next visit
    void fetch("/api/cookie-notice", { method: "POST" }).catch(() => {});
  }

  return (
    <section
      aria-label={t("site.cookies.label")}
      data-glyph-cover
      className="bg-card rounded-page animate-fade-in fixed inset-x-3 bottom-3 z-40 flex flex-col gap-3 p-5 shadow-lg md:right-auto md:bottom-4 md:left-4 md:max-w-md md:p-6 print:hidden"
    >
      <p className="text-foreground text-base">{t("site.cookies.text")}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={acknowledge}>
          {t("site.cookies.acknowledge")}
        </Button>
        <Link to="/privacy" className={buttonVariants({ variant: "outline" })}>
          {t("site.cookies.privacy")}
        </Link>
      </div>
    </section>
  );
}
