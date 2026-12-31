/**
 * Whether this is one of our staging sites. Railway sets the variable itself,
 * to the name of the environment it runs ("production", "staging_backend",
 * "staging_frontend"). Only a name that starts with "staging" counts, so the
 * live site can never be taken for one, whatever its environment is called.
 */
export function isStagingSite(env: NodeJS.ProcessEnv = process.env): boolean {
  return /^staging/i.test(env.RAILWAY_ENVIRONMENT_NAME ?? "");
}
