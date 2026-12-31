import type { Route } from "./+types/$";

import { RouteErrorContent } from "~/components/route-error-content";
import { PageContainer } from "~/components/section";
import { textFromMatches } from "~/features/site-text/meta";

/**
 * Every address no other route knows. Without it the 404 would fall through
 * to the root error boundary, which has no header, footer or edited texts.
 */
export function loader() {
  throw new Response("Not found", { status: 404 });
}

export const action = loader;

export const meta: Route.MetaFunction = ({ matches }) => [
  { title: textFromMatches(matches)("site.error.notFoundTitle") },
];

export default function NotFoundPage() {
  return null;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return (
    <PageContainer className="grow pt-10 pb-24 md:pt-16">
      <RouteErrorContent error={error} />
    </PageContainer>
  );
}
