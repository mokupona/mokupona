import { MenuIcon, XIcon } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ElementType,
  type RefObject,
} from "react";
import { Form, Link, useLocation } from "react-router";

import { BrandLockup } from "./brand-lockup";

import { InstagramIcon } from "~/components/icons";
import { ADMIN_ROLE_NAMES } from "~/features/auth/roles";
import { useText } from "~/features/site-text/site-text-context";
import type { Text } from "~/features/site-text/text";
import { Glyph, type GlyphWord } from "~/features/sitelen/sprite";
import { useOptionalUser } from "~/hooks/useOptionalUser";
import { cn } from "~/lib/utils";
import { useCateringEnabled } from "~/shared/root-data";

const INSTAGRAM_URL = "https://instagram.com/mokupona";

type NavItem =
  | {
      kind: "link";
      label: string;
      to: string;
      /** the toki pona word that stands beside it in the phone menu */
      glyph: GlyphWord;
      isActive: (pathname: string) => boolean;
      prefetch?: "intent";
    }
  | { kind: "instagram" }
  | { kind: "logout" };

function buildNavItems({
  loggedIn,
  isModerator,
  cateringEnabled,
  t,
}: {
  loggedIn: boolean;
  isModerator: boolean;
  cateringEnabled: boolean;
  t: Text;
}): NavItem[] {
  const items: NavItem[] = [
    {
      kind: "link",
      label: t("site.nav.events"),
      to: "/events",
      glyph: "moku",
      // an event's album belongs to the gallery tab, not this one
      isActive: (pathname) =>
        pathname.startsWith("/events") && !pathname.endsWith("/gallery"),
    },
    {
      kind: "link",
      label: t("site.nav.gallery"),
      to: "/gallery",
      glyph: "sitelen",
      // per-event albums live under /events/:id/gallery, so also light up
      // this tab when the reader is inside one
      isActive: (pathname) =>
        pathname.startsWith("/gallery") ||
        (pathname.startsWith("/events") && pathname.endsWith("/gallery")),
    },
    ...(cateringEnabled
      ? [
          {
            kind: "link" as const,
            label: t("site.nav.catering"),
            to: "/catering",
            glyph: "poki" as const,
            isActive: (pathname: string) => pathname.startsWith("/catering"),
          },
        ]
      : []),
    {
      kind: "link",
      label: t("site.nav.about"),
      to: "/about",
      glyph: "jan",
      isActive: (pathname) => pathname.startsWith("/about"),
    },
    { kind: "instagram" },
  ];

  if (isModerator) {
    items.push({
      kind: "link",
      label: t("site.nav.admin"),
      to: "/admin",
      glyph: "ilo",
      prefetch: "intent",
      isActive: (pathname) => pathname.startsWith("/admin"),
    });
  }

  if (loggedIn) {
    items.push(
      {
        kind: "link",
        label: t("site.nav.account"),
        to: "/me",
        glyph: "pilin",
        isActive: (pathname) => pathname === "/me",
      },
      { kind: "logout" },
    );
  }

  return items;
}

/**
 * `hideAtTop`: the page opens without a header. It's fixed,
 * and slides down with the scroll — one px per px from the very first one,
 * fully in once the page has scrolled its height, and back up the same way.
 * Keyboard focus inside it shows it outright. Decoration behind the page —
 * the landing page's glyphs — passes under it.
 */
export function SiteNav({
  hideAtTop = false,
  sticky = true,
}: {
  hideAtTop?: boolean;
  sticky?: boolean;
}) {
  const optionalUser = useOptionalUser();
  const t = useText();
  const navRef = useRef<HTMLElement>(null);
  useScrollReveal(navRef, hideAtTop);
  const loggedIn = Boolean(optionalUser);
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const isModerator = (ADMIN_ROLE_NAMES as readonly string[]).includes(
    optionalUser?.role.name ?? "",
  );

  const navItems = buildNavItems({
    loggedIn,
    isModerator,
    cateringEnabled: useCateringEnabled(),
    t,
  });

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const sectionLinkClasses = (active: boolean) =>
    cn(
      "focus-visible:outline-ring flex h-10 items-center rounded-full px-4 transition-colors focus-visible:outline-2",
      active
        ? "bg-blush text-primary"
        : "hover:bg-foreground/5 hover:text-foreground",
    );

  return (
    <>
      <nav
        ref={navRef}
        // the glyph backdrop ignores the pointer over anything marked this way
        data-glyph-cover
        // until hydration places it, a hideAtTop header starts out of sight
        data-hidden={hideAtTop ? "" : undefined}
        className={cn(
          // a white bar floating over the page; it stays in reach on scroll,
          // except in the admin area, whose own menu takes that spot
          "z-40 px-3 pt-3 md:px-4",
          !hideAtTop && (sticky ? "sticky top-(--top-bar)" : "relative"),
          // --nav-offset is set from the scroll position by useScrollReveal
          hideAtTop &&
            "fixed inset-x-0 top-(--top-bar) [translate:0_var(--nav-offset,-100%)] focus-within:[translate:0_0] data-hidden:pointer-events-none data-hidden:focus-within:pointer-events-auto",
        )}
      >
        <div className="bg-card rounded-page flex h-16 items-center justify-between pr-3 pl-6 shadow-sm max-md:hidden">
          <BrandLockup to="/" showWordmark={false} logoClassName="size-11" />

          <div className="text-foreground/85 flex items-center gap-1 text-[0.95rem] font-semibold">
            {navItems.map((item) => {
              switch (item.kind) {
                case "link":
                  return (
                    <Link
                      key={item.label}
                      to={item.to}
                      prefetch={item.prefetch}
                      className={sectionLinkClasses(
                        item.isActive(location.pathname),
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                case "instagram":
                  return (
                    <a
                      key="instagram"
                      href={INSTAGRAM_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:bg-foreground/5 hover:text-foreground focus-visible:outline-ring flex size-10 items-center justify-center rounded-full transition-colors focus-visible:outline-2"
                    >
                      <InstagramIcon className="size-5" />
                      <span className="sr-only">{t("site.nav.instagram")}</span>
                    </a>
                  );
                case "logout":
                  return (
                    <Form key="logout" action="/logout" method="POST">
                      <button className={sectionLinkClasses(false)}>
                        {t("site.nav.logout")}
                      </button>
                    </Form>
                  );
              }
            })}
          </div>
        </div>

        <div className="bg-card flex h-14 items-center justify-between rounded-[20px] pr-2 pl-4 shadow-sm md:hidden">
          <BrandLockup to="/" showWordmark={false} logoClassName="size-10" />
          <button
            type="button"
            aria-label={t("site.nav.openMenu")}
            aria-expanded={menuOpen}
            className="focus-visible:outline-ring flex size-11 items-center justify-center rounded-md focus-visible:outline-2"
            onClick={() => setMenuOpen(true)}
          >
            <MenuIcon className="size-6" />
          </button>
        </div>
      </nav>

      {menuOpen ? (
        <MobileMenu navItems={navItems} onClose={() => setMenuOpen(false)} />
      ) : null}
    </>
  );
}

/**
 * Slides a fixed header in with the scroll: its offset is -(its height) at
 * the top of the page and reaches 0 once the page has scrolled that far.
 * Written straight to the element each frame rather than through state, so
 * scrolling doesn't re-render the nav.
 */
function useScrollReveal(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const nav = ref.current;
    if (!enabled || !nav) return;
    let frame = 0;
    const place = () => {
      frame = 0;
      const height = nav.offsetHeight;
      const offset = Math.min(0, window.scrollY - height);
      nav.style.setProperty("--nav-offset", `${offset}px`);
      nav.toggleAttribute("data-hidden", offset <= -height);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    place();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
      nav.style.removeProperty("--nav-offset");
    };
  }, [ref, enabled]);
}

function MobileMenu({
  navItems,
  onClose: closeMenu,
}: {
  navItems: NavItem[];
  onClose: () => void;
}) {
  const t = useText();

  return (
    <div className="tone-ink animate-menu-in fixed inset-0 z-50 flex flex-col overflow-y-auto md:hidden">
      <div className="flex h-14 shrink-0 items-center justify-end pt-3 pr-5">
        <button
          type="button"
          aria-label={t("site.nav.closeMenu")}
          className="focus-visible:outline-ring flex size-11 items-center justify-center rounded-md focus-visible:outline-2"
          onClick={closeMenu}
        >
          <XIcon className="size-6" />
        </button>
      </div>

      <div className="flex flex-1 flex-col px-5 pt-4 pb-8">
        <div className="flex flex-col gap-1">
          {navItems.map((item, index) => {
            switch (item.kind) {
              case "link":
                return (
                  <MobileMenuLink key={item.label} to={item.to}>
                    <Glyph
                      word={item.glyph}
                      delay={150 + index * 110}
                      className="size-14 shrink-0"
                    />
                    {item.label}
                  </MobileMenuLink>
                );
              case "instagram":
                return null;
              case "logout":
                return (
                  <Form key="logout" action="/logout" method="POST">
                    <MobileMenuLink as="button" className="w-full text-left">
                      <Glyph
                        word="tawa"
                        delay={150 + index * 110}
                        className="size-14 shrink-0"
                      />
                      {t("site.nav.logout")}
                    </MobileMenuLink>
                  </Form>
                );
            }
          })}
        </div>

        <div className="mt-auto flex flex-col gap-3 pt-10">
          <div className="text-muted-foreground flex flex-wrap gap-x-6 text-base">
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2"
            >
              {t("site.nav.instagram")}
            </a>
            <Link to="/privacy" className="py-2">
              {t("site.footer.privacy")}
            </Link>
            <Link to="/impressum" className="py-2">
              {t("site.footer.impressum")}
            </Link>
          </div>
          <span className="text-muted-foreground text-sm">
            {t("site.footer.tagline")}
          </span>
        </div>
      </div>
    </div>
  );
}

type MobileMenuLinkProps =
  | (ComponentProps<typeof Link> & { as?: never })
  | (Omit<ComponentProps<typeof Link>, "to"> & {
      as: ElementType;
      to?: never;
    });

function MobileMenuLink(props: MobileMenuLinkProps) {
  const { as, className, children, ...rest } = props;
  const Component = as ?? Link;

  return (
    <Component
      className={cn(
        "font-heading focus-visible:outline-ring flex items-center gap-4 rounded-md py-1 text-4xl font-semibold tracking-tight focus-visible:outline-2",
        className,
      )}
      {...rest}
    >
      {children}
    </Component>
  );
}
