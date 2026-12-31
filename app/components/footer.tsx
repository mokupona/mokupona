import { Link } from "react-router";

import { Eyebrow } from "./section";

import { useText } from "~/features/site-text/site-text-context";
import { Glyph } from "~/features/sitelen/sprite";
import { useCateringEnabled } from "~/shared/root-data";

const linkClasses =
  "text-foreground/85 hover:text-foreground focus-visible:outline-ring w-fit rounded-sm py-1.5 text-base underline-offset-4 hover:underline focus-visible:outline-2";

/** `compact`: a single line, for the admin area. */
export function Footer({ compact = false }: { compact?: boolean }) {
  const t = useText();
  const cateringEnabled = useCateringEnabled();

  if (compact) {
    return (
      <footer className="text-muted-foreground relative flex flex-wrap items-center gap-x-6 gap-y-1 border-t px-5 py-5 text-sm md:px-10">
        <span className="mr-auto">{t("site.footer.tagline")}</span>
        <Link to="/privacy" className="hover:text-foreground py-1">
          {t("site.footer.privacy")}
        </Link>
        <Link to="/impressum" className="hover:text-foreground py-1">
          {t("site.footer.impressum")}
        </Link>
      </footer>
    );
  }

  return (
    <footer className="bg-background relative px-3 pb-3 md:px-4 md:pb-4">
      <div className="tone-ink rounded-page overflow-hidden px-6 pt-10 pb-8 md:px-12 md:pt-14 md:pb-10">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div className="flex flex-col gap-4">
            <img
              src="/naive-title.svg?v=alpha"
              width={1258}
              height={368}
              alt={t("site.brand.name")}
              loading="lazy"
              // the drawn wordmark, turned to white chalk for the dark ground
              className="h-auto w-64 max-w-full brightness-0 invert md:w-96"
            />
            <span className="text-muted-foreground text-base">
              {t("site.footer.tagline")}
            </span>
          </div>

          <div className="flex gap-12 md:gap-20">
            <div className="flex flex-col">
              <Eyebrow tone="light" className="mb-1">
                {t("site.footer.explore")}
              </Eyebrow>
              <Link to="/events" className={linkClasses}>
                {t("site.nav.events")}
              </Link>
              <Link to="/gallery" className={linkClasses}>
                {t("site.nav.gallery")}
              </Link>
              {cateringEnabled ? (
                <Link to="/catering" className={linkClasses}>
                  {t("site.nav.catering")}
                </Link>
              ) : null}
              <Link to="/about" className={linkClasses}>
                {t("site.nav.about")}
              </Link>
            </div>
            <div className="flex flex-col">
              <Eyebrow tone="light" className="mb-1">
                {t("site.footer.follow")}
              </Eyebrow>
              <a
                href="https://instagram.com/mokupona"
                target="_blank"
                rel="noopener noreferrer"
                className={linkClasses}
              >
                {t("site.nav.instagram")}
              </a>
              <Link to="/privacy" className={linkClasses}>
                {t("site.footer.privacy")}
              </Link>
              <Link to="/impressum" className={linkClasses}>
                {t("site.footer.impressum")}
              </Link>
            </div>
          </div>
        </div>

        <div aria-hidden="true" className="mt-10 flex gap-3 md:mt-12 md:gap-5">
          {FOOTER_GLYPHS.map((word) => (
            <Glyph
              key={word}
              word={word}
              animate={false}
              className="size-10 md:size-14"
            />
          ))}
        </div>
      </div>
    </footer>
  );
}

/** person, good, food, community, fire */
const FOOTER_GLYPHS = ["jan", "pona", "moku", "kulupu", "seli"] as const;
