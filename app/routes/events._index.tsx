import type { Route } from "./+types/events._index";

import { HandDrawnRule } from "~/components/hand-drawn";
import {
  PageContainer,
  PageHeader,
  pageTitleClassName,
  SectionDivider,
} from "~/components/section";
import { buttonVariants } from "~/components/ui/button";
import {
  CompactEventCard,
  DinnerPanel,
  EventGrid,
  FeaturedEventCard,
} from "~/features/events/components/event-card";
import {
  orderEventsByStatus,
  partitionEvents,
} from "~/features/events/event-status";
import { toEventCardModel } from "~/features/events/view-models.server";
import { textFromMatches } from "~/features/site-text/meta";
import { useText } from "~/features/site-text/site-text-context";
import { cn } from "~/lib/utils";
import { getEventsWithAddress } from "~/models/event.server";

export const loader = async () => {
  const events = await getEventsWithAddress();

  return { events: events.map(toEventCardModel) };
};

export const meta: Route.MetaFunction = ({ matches }) => [
  { title: textFromMatches(matches)("events.meta.title") },
];

export default function EventsIndexPage({ loaderData }: Route.ComponentProps) {
  const { events } = loaderData;
  const t = useText();

  const now = new Date();
  const { upcoming: upcomingEvents, past } = partitionEvents(events, now);
  const pastEvents = orderEventsByStatus(past, now);

  // One dinner gets the big card. Any others still appear below rather than
  // being dropped — a scheduled dinner nobody can find is a dinner nobody can
  // book — but they stay compact so the next one keeps the page.
  const [nextDinner, ...laterDinners] = upcomingEvents;

  return (
    <main className="grow pb-20 md:pb-28">
      <PageHeader
        tone="ink"
        glyphs={["moku", "tomo", "kulupu"]}
        eyebrow={t("events.index.eyebrow")}
        title={t("events.index.title")}
        intro={
          upcomingEvents.length > 0
            ? t("events.index.introUpcoming")
            : t("events.index.introEmpty")
        }
      />

      <div className="pt-3 md:pt-4">
        <DinnerPanel>
          {nextDinner ? (
            <>
              <SectionDivider className="mb-6" handwritten="nextDinner" />
              <FeaturedEventCard event={nextDinner} />
            </>
          ) : (
            <EmptyState />
          )}
        </DinnerPanel>
      </div>

      <PageContainer as="div">
        {laterDinners.length > 0 ? (
          <section className="pt-14 md:pt-20">
            <SectionDivider className="mb-6">
              {t("events.index.alsoComingUp")}
            </SectionDivider>
            <EventGrid>
              {laterDinners.map((event) => (
                <CompactEventCard key={event.id} event={event} />
              ))}
            </EventGrid>
          </section>
        ) : null}

        {pastEvents.length > 0 ? (
          <section className="pt-14 md:pt-20">
            <SectionDivider className="mb-6" handwritten="pastDinners" />
            <EventGrid>
              {pastEvents.map((event) => (
                <CompactEventCard key={event.id} event={event} />
              ))}
            </EventGrid>
          </section>
        ) : null}
      </PageContainer>
    </main>
  );
}

function EmptyState() {
  const t = useText();

  return (
    <div className="flex flex-col gap-4">
      <HandDrawnRule className="text-crayon w-32" />
      <span className="text-muted-foreground text-sm font-semibold">
        {t("events.empty.label")}
      </span>
      <h2 className={cn("max-w-md", pageTitleClassName)}>
        {t("events.empty.heading")}
      </h2>
      <p className="text-muted-foreground max-w-md text-lg whitespace-pre-line">
        {t("events.empty.body")}
      </p>
      <a
        href="https://instagram.com/mokupona"
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          buttonVariants({ variant: "paper", size: "lg" }),
          "mt-1 w-fit",
        )}
      >
        {t("events.empty.instagram")}
      </a>
    </div>
  );
}
