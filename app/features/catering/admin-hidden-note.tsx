import { Link } from "react-router";

/** Tells staff that they are looking at a page visitors can't open. */
export function AdminHiddenNote() {
  return (
    <p
      role="status"
      className="tone-ink mx-3 mt-3 rounded-lg px-5 py-3 text-base md:mx-4"
    >
      The catering page is switched off, so only moderators and admins see this.{" "}
      <Link
        to="/admin/catering"
        className="font-semibold underline underline-offset-4"
      >
        Switch it on
      </Link>
    </p>
  );
}
