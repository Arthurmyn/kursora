import type { NextConfig } from "next";

// The platform moved from the site root to /app; keep old bookmarks and links working.
const MOVED_TO_APP = [
  "learn", "flashcards", "review", "practice", "settings", "reading", "writing", "speaking", "mock",
  "profile", "listening", "library", "exam",
];

const nextConfig: NextConfig = {
  async redirects() {
    // `:rest*` matches zero or more segments, so `/learn` and `/listening/training` are both covered.
    // /writing also names a folder in public/ (task images), and redirects run before public files,
    // so only the bare page path moves there.
    return MOVED_TO_APP.map((p) =>
      p === "writing"
        ? { source: "/writing", destination: "/app/writing", permanent: true }
        : { source: `/${p}/:rest*`, destination: `/app/${p}/:rest*`, permanent: true },
    );
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
