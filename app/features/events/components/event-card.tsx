import type { ReactNode } from "react";
import { Link } from "react-router";

import { formatEventMonthYear } from "../date-format";
import type { EventCardModel } from "../view-models";

import {
  EventDateHeading,
  EventLocationFact,
  EventPriceFact,
  EventSeatsFact,
} from "./event-facts";

import { CoverImage } from "~/components/cover-image";
import { PageContainer, SecondaryCTA } from "~/components/section";
import { Badge } from "~/components/ui/badge";
import { buttonVariants } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { useText } from "~/features/site-text/site-text-context";

/** The band of sage paper the next dinner is laid out on. */
export function DinnerPanel({ children }: { children: ReactNode }) {
  return (
    <div className="px-3 md:px-4">
      <div className="tone-sage rounded-page">
        <PageContainer as="div" className="py-9 max-md:px-5 md:py-14">
          {children}
        </PageContainer>
      </div>
    </div>
  );
}

export function EventGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-10 lg:grid-cols-4">
      {children}
    </div>
  );
}

export function FeaturedEventCard({
  event,
  isNext = true,
  /** The landing page hides these; /events keeps them for choosing. */
  showFacts = true,
}: {
  event: EventCardModel;
  isNext?: boolean;
  showFacts?: boolean;
}) {
  const t = useText();

  return (
    // No card: the photograph and the type sit straight on the panel
    // (DinnerPanel), and the column gap does the separating.
    <article className="flex flex-col gap-6 lg:flex-row lg:gap-12">
      <div className="paper-photo lg:w-3/5 lg:shrink-0">
        <CoverImage
          image={event.image}
          alt=""
          sizes="(min-width: 1024px) 584px, 100vw"
          className="w-full"
        />
        {isNext ? (
          // a torn paper banner stuck on the photo's corner
          <div className="absolute top-3 left-3 -rotate-2">
            <Badge pill className="paper-torn border-0 bg-transparent">
              {t("events.card.nextBadge")}
            </Badge>
          </div>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-4">
        <EventDateHeading date={event.date} />

        <h2 className="line-clamp-3 text-3xl leading-[1.08] tracking-tight lg:text-[2.6rem]">
          {event.title}
        </h2>

        <p className="text-muted-foreground line-clamp-3 text-base lg:text-lg">
          {event.description}
        </p>

        {showFacts ? (
          <div className="text-muted-foreground flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
            <EventLocationFact addressLine={event.addressLine} />
            <EventPriceFact price={event.price} />
            <EventSeatsFact
              slots={event.slots}
              signupsClosed={event.signupsClosed}
            />
          </div>
        ) : null}

        <div className="mt-1 flex flex-col gap-4 md:flex-row md:items-center md:gap-5">
          {/* nothing to reserve once the signups are closed: the page is
              still worth a read */}
          {event.signupsClosed ? null : (
            <Link
              to={`/events/${event.id}#sign-up`}
              className={buttonVariants({ variant: "paper" })}
            >
              {t("events.card.reserve")}
            </Link>
          )}
          <SecondaryCTA
            to={`/events/${event.id}`}
            className={event.signupsClosed ? undefined : "max-md:hidden"}
          >
            {t("events.card.readMore")}
          </SecondaryCTA>
        </div>
      </div>
    </article>
  );
}

export function CompactEventCard({ event }: { event: EventCardModel }) {
  const t = useText();
  const eventDate = new Date(event.date);
  const hasGallery = event.galleryImageCount > 0;

  return (
    <Link
      to={hasGallery ? `/events/${event.id}/gallery` : `/events/${event.id}`}
      className="group focus-visible:outline-ring flex flex-col gap-2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      {/* torn paper like the rest of the photos; it stays put on hover, the
          title's underline is the hover cue */}
      <div className="paper-photo">
        <CoverImage
          image={event.image}
          alt=""
          sizes="(min-width: 768px) 300px, 45vw"
          className="w-full"
        />
      </div>
      <span className="text-muted-foreground flex items-center gap-2 text-sm">
        <time dateTime={eventDate.toISOString()} suppressHydrationWarning>
          {formatEventMonthYear(eventDate)}
        </time>
        {hasGallery ? <span aria-hidden="true">·</span> : null}
        {hasGallery ? (
          <span>
            {t(
              event.galleryImageCount === 1
                ? "site.photoCount.one"
                : "site.photoCount.other",
              { count: event.galleryImageCount },
            )}
          </span>
        ) : null}
      </span>
      <h3 className="text-lg leading-tight decoration-2 underline-offset-4 group-hover:underline md:text-xl">
        {event.title}
      </h3>
    </Link>
  );
}
