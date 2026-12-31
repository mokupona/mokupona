import type { ReactNode } from "react";
import { Link } from "react-router";

import {
  Eyebrow,
  GlyphTrio,
  segmentGroupClassName,
  segmentVariants,
} from "./section";

import { useText } from "~/features/site-text/site-text-context";

interface AuthShellBrandCopy {
  eyebrow: string;
  heading: ReactNode;
  body?: ReactNode;
}

interface AuthShellProps {
  mode?: "login" | "join";
  search?: string;
  brand?: AuthShellBrandCopy;
  children: ReactNode;
}

export function AuthShell({
  mode,
  search,
  brand: brandCopy,
  children,
}: AuthShellProps) {
  const t = useText();
  const brand = brandCopy ?? {
    eyebrow: t("auth.shell.eyebrow"),
    heading: t("auth.shell.heading"),
    body: t("auth.shell.body"),
  };

  return (
    <div className="grid grow gap-4 px-3 pt-3 pb-12 md:grid-cols-2 md:gap-8 md:px-4 md:pb-16">
      <div className="tone-sage rounded-page flex flex-col justify-between gap-6 p-6 md:p-12">
        <GlyphTrio words={["tomo", "jan", "moku"]} />
        <div className="flex flex-col gap-2 md:gap-4">
          <Eyebrow variant="kicker" tone="light">
            {brand.eyebrow}
          </Eyebrow>
          <h2 className="text-3xl leading-[1.05] tracking-tight md:text-5xl">
            {brand.heading}
          </h2>
          {brand.body ? (
            <p className="text-muted-foreground max-w-md text-lg max-md:hidden">
              {brand.body}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col px-3 py-4 md:justify-center md:px-10 md:py-16">
        <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:gap-5">
          {mode ? <ModeToggle mode={mode} search={search} /> : null}
          {children}
        </div>
      </div>
    </div>
  );
}

function ModeToggle({ mode, search }: Pick<AuthShellProps, "mode" | "search">) {
  const t = useText();

  return (
    <div className={segmentGroupClassName}>
      <Link
        to={{ pathname: "/login", search }}
        className={segmentVariants({ active: mode === "login" })}
        aria-current={mode === "login" ? "page" : undefined}
      >
        {t("auth.toggle.login")}
      </Link>
      <Link
        to={{ pathname: "/join", search }}
        className={segmentVariants({ active: mode === "join" })}
        aria-current={mode === "join" ? "page" : undefined}
      >
        {t("auth.toggle.join")}
      </Link>
    </div>
  );
}
