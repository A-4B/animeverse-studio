import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Prisma ships native query engines; keep it out of the server bundle.
  serverExternalPackages: ["@prisma/client"],
};

export default nextConfig;
