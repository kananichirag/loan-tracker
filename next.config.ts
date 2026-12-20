import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Test builds set NEXT_DIST_DIR so they never overwrite the .next folder
  // that a running `npm run dev` is using (that causes "Cannot find module './NNN.js'").
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // The small "N" dev badge sat on top of the phone bottom nav. Build errors still show.
  devIndicators: false,
};

export default nextConfig;
