import type { KnipConfig } from "knip";

const config: KnipConfig = {
  workspaces: {
    // Standalone CLI tools for the LLM docs (docs/llm): run with node, not imported anywhere.
    ".": {
      entry: ["scripts/check-llm-queries.mjs", "scripts/finance-digest.mjs"],
    },
    "apps/crawler": {
      ignore: ["src/hooks/helpers.ts"],
    },
    "apps/web": {
      entry: ["e2e/mock-crawler-server.ts"],
    },
    "packages/db": {
      entry: ["src/migrate.ts"],
    },
  },
};

export default config;
