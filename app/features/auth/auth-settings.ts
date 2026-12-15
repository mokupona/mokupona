export const AUTH_TOGGLES = ["emailSignup"] as const;
export type AuthToggle = (typeof AUTH_TOGGLES)[number];

/** Which self-service auth paths are currently open. */
export type AuthSettings = Record<AuthToggle, boolean>;

export const AUTH_TOGGLE_COPY = {
  emailSignup: {
    label: "email sign-ups",
    description: "lets anyone create an account from the sign-up form.",
  },
} satisfies Record<AuthToggle, { label: string; description: string }>;

// Google sign-in has no switch: it is always on wherever GOOGLE_CLIENT_ID and
// GOOGLE_CLIENT_SECRET are set (see auth.server.ts).

// What visitors read while a toggle is off lives with the other site texts:
// auth.join.closed and auth.join.emailClosed.
