import { MetadataRoute } from "next";

const BASE_URL = "https://stakelite.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const games = ["dice", "crash", "coinflip", "slots", "roulette", "mines", "plinko"];

  return [
    { url: BASE_URL, lastModified: new Date(), changeFrequency: "weekly",  priority: 1.0 },
    { url: `${BASE_URL}/leaderboard`, lastModified: new Date(), changeFrequency: "hourly", priority: 0.8 },
    ...games.map((g) => ({
      url: `${BASE_URL}/games/${g}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
