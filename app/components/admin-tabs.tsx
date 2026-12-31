import {
  CalendarDaysIcon,
  ChartColumnIcon,
  CookingPotIcon,
  HandHeartIcon,
  HouseIcon,
  ImagesIcon,
  MapPinIcon,
  RefreshCwIcon,
  SettingsIcon,
  TypeIcon,
  UsersIcon,
  UtensilsIcon,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router";

import { cn } from "~/lib/utils";

export interface AdminTabCounts {
  events: number;
  locations: number;
  board: number;
  volunteers: number;
  users: number | null;
}

interface AdminTab {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  countKey?: keyof AdminTabCounts;
  adminOnly?: boolean;
}

/** Grouped by what someone comes to do; the groups are set apart by a gap. */
const TAB_GROUPS: AdminTab[][] = [
  [
    { to: "/admin", label: "overview", icon: HouseIcon, end: true },
    { to: "/admin/stats", label: "stats", icon: ChartColumnIcon },
  ],
  [
    {
      to: "/admin/events",
      label: "events",
      icon: CalendarDaysIcon,
      countKey: "events",
    },
    {
      to: "/admin/locations",
      label: "locations",
      icon: MapPinIcon,
      countKey: "locations",
    },
    { to: "/admin/gallery", label: "gallery", icon: ImagesIcon },
    {
      to: "/admin/catering",
      label: "catering",
      icon: CookingPotIcon,
    },
    { to: "/admin/texts", label: "texts", icon: TypeIcon },
  ],
  [
    {
      to: "/admin/board-members",
      label: "board",
      icon: UtensilsIcon,
      countKey: "board",
    },
    {
      to: "/admin/volunteers",
      label: "volunteers",
      icon: HandHeartIcon,
      countKey: "volunteers",
    },
    {
      to: "/admin/users",
      label: "users",
      icon: UsersIcon,
      countKey: "users",
      adminOnly: true,
    },
  ],
  [
    {
      to: "/admin/settings",
      label: "settings",
      icon: SettingsIcon,
      adminOnly: true,
    },
    { to: "/admin/sync", label: "sync", icon: RefreshCwIcon, adminOnly: true },
  ],
];

/**
 * The admin menu: a side menu on a wide window, a row that scrolls sideways
 * on phones. `bar` keeps the row at every width, for pages that need the
 * whole window for a table.
 */
export function AdminTabs({
  counts,
  isAdmin,
  bar = false,
}: {
  counts: AdminTabCounts;
  isAdmin: boolean;
  bar?: boolean;
}) {
  const navRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  // bring the current section into view in the scrolling row
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>("[aria-current=page]");
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollTo({
      left: active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2,
    });
  }, [pathname]);

  return (
    <nav
      ref={navRef}
      aria-label="Admin sections"
      className={cn(
        "scrollbar-hidden bg-background relative flex gap-1 overflow-x-auto px-3 py-3 whitespace-nowrap max-lg:sticky max-lg:top-(--top-bar) max-lg:z-20 md:px-4",
        !bar &&
          "lg:sticky lg:top-(--top-bar) lg:max-h-[calc(100svh-var(--top-bar))] lg:w-60 lg:shrink-0 lg:flex-col lg:gap-5 lg:self-start lg:overflow-y-auto lg:py-6",
      )}
    >
      {TAB_GROUPS.map((group, index) => (
        <div
          key={index}
          className={cn("flex gap-1", !bar && "lg:flex-col lg:gap-0.5")}
        >
          {group.map((tab) => {
            if (tab.adminOnly && !isAdmin) return null;
            const count = tab.countKey ? counts[tab.countKey] : null;

            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end ?? false}
                prefetch="intent"
                className={({ isActive }) =>
                  cn(
                    "focus-visible:outline-ring inline-flex h-10 shrink-0 items-center gap-2.5 rounded-md px-3 text-[0.95rem] font-semibold transition-colors focus-visible:outline-2",
                    isActive
                      ? "bg-ink-strong text-paper"
                      : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
                  )
                }
              >
                <tab.icon aria-hidden className="size-4.5 shrink-0" />
                {tab.label}
                {count !== null ? (
                  <span
                    className={cn(
                      "text-xs font-semibold tabular-nums opacity-75",
                      !bar && "lg:ml-auto",
                    )}
                  >
                    {count}
                  </span>
                ) : null}
              </NavLink>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
