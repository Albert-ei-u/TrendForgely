// Site-wide settings used by metadata, legal pages and the share image.
// Update `url` and `contactEmail` before launch.
export const site = {
  name: "TrendForgely",
  tagline: "Catch the trend. Ship the content.",
  description:
    "TrendForgely spots what's rising right now and turns it into scripts, captions, thumbnails and short videos for every platform.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "support@example.com",
  lastUpdated: "October 5, 2026",
};
