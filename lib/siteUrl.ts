// The site's public address, used for share cards and the sitemap.
// On Vercel this is filled in automatically; set NEXT_PUBLIC_SITE_URL to use your own domain.
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
