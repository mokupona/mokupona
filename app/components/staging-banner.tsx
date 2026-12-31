import { useText } from "~/features/site-text/site-text-context";

/**
 * The yellow stripe that tells our staging sites from the live one. It stays
 * at the top while the page scrolls; everything else that sticks there sits
 * below it by --top-bar, which root.tsx sets to its height (h-9).
 */
export function StagingBanner() {
  const t = useText();

  return (
    <div
      data-glyph-cover
      className="sticky top-0 z-45 flex h-9 shrink-0 items-center justify-center bg-[rgb(255_214_10)] px-4 text-center text-sm font-semibold text-black print:hidden"
    >
      <p className="truncate">{t("site.staging.banner")}</p>
    </div>
  );
}
