import type { NextConfig } from "next";
import { validatePublicSupabaseEnvironment } from "./lib/supabase/security";

validatePublicSupabaseEnvironment(process.env);

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
