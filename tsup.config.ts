import { defineConfig } from "tsup";

export default defineConfig({
  entry: { index: "src/index.ts", dns: "src/dns.ts" },
  format: ["esm", "cjs"],
  dts: true,
  target: "es2022",
  platform: "neutral",
  external: ["node:dns/promises", "node:url"],
  removeNodeProtocol: false,
  clean: true,
});
