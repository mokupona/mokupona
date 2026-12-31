import type { EventCardModel } from "../view-models";

import {
  CompactEventCard,
  DinnerPanel,
  EventGrid,
  FeaturedEventCard,
} from "./event-card";

import {
  PageContainer,
  SecondaryCTA,
  SectionDivider,
} from "~/components/section";
import { useText } from "~/features/site-text/site-text-context";

type LandingDinnersSectionProps = {
  upcoming: EventCardModel[];
  /** The trimmed, ordered past dinners — rendered as-is. */
  past: EventCardModel[];
  /** Whether any past dinners were left off, which the tile leads to. */
  hasMore: boolean;
};

/**
 * The dinners the landing page shows once you scroll past the title card:
 * the single next gathering, then a few of the dinners already eaten.
 * The featured card drops its facts row here — price, seats and location are
 * for deciding, and the decision happens on the dinner's own page.
 */
export function LandingDinnersSection({
  upcoming,
  past,
  hasMore,
}: LandingDinnersSectionProps) {
  const t = useText();
  const nextDinner = upcoming.at(0);

  return (
    <section className="pb-16 md:pb-24">
      <DinnerPanel>
        <SectionDivider className="mb-6" handwritten="nextDinner" />
        {nextDinner ? (
          <FeaturedEventCard event={nextDinner} showFacts={false} />
        ) : (
          <p className="text-muted-foreground max-w-md text-lg">
            {t("landing.dinners.empty")}
          </p>
        )}
      </DinnerPanel>

      <PageContainer as="div">
        {past.length > 0 ? (
          <>
            <SectionDivider
              className="mt-14 mb-6 md:mt-20"
              handwritten="pastDinners"
            />
            <EventGrid>
              {past.map((event) => (
                <CompactEventCard key={event.id} event={event} />
              ))}
              {hasMore ? <SeeMoreTile /> : null}
            </EventGrid>
          </>
        ) : null}

        {/* The tile already leads to /events, so the link would only repeat it. */}
        {!hasMore && (past.length > 0 || nextDinner) ? (
          <div className="mt-10 flex justify-center md:mt-14">
            <SecondaryCTA to="/events">
              {t("landing.dinners.seeAll")}
            </SecondaryCTA>
          </div>
        ) : null}
      </PageContainer>
    </section>
  );
}

/**
 * Sits in the grid slot after the last past dinner. No border or fill — it
 * borrows the 3:2 of the cover images only to sit on their centre line, so
 * the link reads as part of the row rather than a fourth card.
 */
function SeeMoreTile() {
  const t = useText();

  return (
    <div className="flex aspect-3/2 items-center justify-center">
      <SecondaryCTA to="/events">{t("landing.dinners.seeMore")}</SecondaryCTA>
    </div>
  );
}
