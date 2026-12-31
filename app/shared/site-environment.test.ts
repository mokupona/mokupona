import { describe, expect, it } from "vitest";

import { isStagingSite } from "./site-environment.server";

describe("isStagingSite", () => {
  it("knows our staging environments", () => {
    for (const name of ["staging_backend", "staging_frontend", "staging"]) {
      expect(isStagingSite({ RAILWAY_ENVIRONMENT_NAME: name })).toBe(true);
    }
  });

  it("never takes the live site or a laptop for staging", () => {
    for (const env of [
      { RAILWAY_ENVIRONMENT_NAME: "production" },
      { RAILWAY_ENVIRONMENT_NAME: "live" },
      { RAILWAY_ENVIRONMENT_NAME: "" },
      {},
    ]) {
      expect(isStagingSite(env)).toBe(false);
    }
  });
});
