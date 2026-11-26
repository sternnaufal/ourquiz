import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  reactCompiler: true,
  outputFileTracingIncludes: {
    "/**": ["./data/ourquiz.db"],
  },
};

export default nextConfig;
