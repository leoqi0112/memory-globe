import type { NextConfig } from "next";

const shared: NextConfig = {
  // Without these two, `next dev` writes an AGENTS.md into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
  devIndicators: false,
};

const onThisComputer: NextConfig = {
  // Files that end in ".server.ts" are the part that asks Claude, which needs a server.
  pageExtensions: ["server.ts", "tsx", "ts"],
  env: { HAS_SERVER: "yes" },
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

/** Set by the workflow that publishes the site: the folder GitHub Pages serves it from, such as "/memory-globe". */
const pagesBasePath = process.env.PAGES_BASE_PATH;

// GitHub Pages has no server for the app to run on, so there it is exported as a folder of files. Both versions are
// built in .next. After building this one here, build the normal one again before starting the app.
const onGitHubPages: NextConfig = { output: "export", basePath: pagesBasePath, env: { HAS_SERVER: "no" } };

const nextConfig: NextConfig = { ...shared, ...(pagesBasePath === undefined ? onThisComputer : onGitHubPages) };

export default nextConfig;
