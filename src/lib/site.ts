/** Vercel sets the production host, so shared links still work when the variable is missing. */
export function siteUrl(env: Record<string, string | undefined> = process.env): string {
  const host = env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = env.NEXT_PUBLIC_SITE_URL || (host ? `https://${host}` : "http://localhost:3000");
  return url.replace(/\/$/, "");
}
