import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Without these two, `next dev` writes an AGENTS.md into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,

  // Browsers store data per address, so localhost and 127.0.0.1 would hold two separate journals. Send everyone to one.
  // The port matches the one in package.json.
  redirects: async () => [
    {
      source: "/:path*",
      has: [{ type: "header", key: "host", value: "localhost:3000" }],
      destination: "http://127.0.0.1:3000/:path*",
      permanent: false,
    },
  ],
};

export default nextConfig;
