import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    dns: "src/dns.ts",
    disposable: "src/disposable.ts",
    react: "src/react.ts",
    dom: "src/dom.ts",
  },
  format: ["esm", "cjs"],
  dts: true,
  target: "es2022",
  platform: "neutral",
  external: ["node:dns/promises", "node:url", "react"],
  removeNodeProtocol: false,
  clean: true,
});
