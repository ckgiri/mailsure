import { describe, expect, it } from "vitest";
import { diffLists, isDomain, parseBlocklist, readModule, renderModule, summarize } from "../scripts/update-disposable.mjs";

// A made-up upstream file: comments, blank lines, Windows line endings, case, duplicates and junk.
const FIXTURE = [
  "# disposable domains",
  "zz-burner.example",
  "",
  "Aa-Throwaway.example\r",
  "  mid.burner.example  ",
  "aa-throwaway.example",
  "not a domain",
  "-bad.example",
  "nodot",
  "under_score.example",
  "inbox.zz-burner.example",
].join("\n");

describe("update-disposable: parsing", () => {
  it("keeps valid domains, sorted, lowercase and unique", () => {
    const { domains, skipped } = parseBlocklist(FIXTURE);
    expect(domains).toEqual(["aa-throwaway.example", "inbox.zz-burner.example", "mid.burner.example", "zz-burner.example"]);
    expect(skipped).toEqual(["not a domain", "-bad.example", "nodot", "under_score.example"]);
  });

  it("validates hostnames", () => {
    expect(isDomain("a.io")).toBe(true);
    expect(isDomain("xn--80ak6aa92e.com")).toBe(true);
    expect(isDomain("a..io")).toBe(false);
    expect(isDomain("a-.io")).toBe(false);
    expect(isDomain(`${"a".repeat(64)}.io`)).toBe(false);
    expect(isDomain("a`b.io")).toBe(false);
    expect(isDomain("a$b.io")).toBe(false);
  });
});

describe("update-disposable: module generation", () => {
  it("round-trips through the generated module", () => {
    const { domains } = parseBlocklist(FIXTURE);
    const source = renderModule(domains);
    expect(source).toContain("CC0 1.0");
    expect(source).toContain("export const COMMUNITY_DISPOSABLE = `");
    expect(readModule(source)).toEqual(domains);
  });

  it("generates one domain per line, so pull requests show a readable diff", () => {
    const source = renderModule(["a.example", "b.example"]);
    expect(source.split("\n")).toContain("a.example");
    expect(source.split("\n")).toContain("b.example");
    expect(source.endsWith("`;\n")).toBe(true);
  });

  it("is stable: the same list gives the same file", () => {
    const { domains } = parseBlocklist(FIXTURE);
    expect(renderModule(domains)).toBe(renderModule(parseBlocklist(FIXTURE).domains));
  });

  it("reads nothing from a file that isn't a generated module", () => {
    expect(readModule("")).toEqual([]);
    expect(readModule("export const X = 1;")).toEqual([]);
  });
});

describe("update-disposable: summary", () => {
  it("counts added and removed domains", () => {
    const diff = diffLists(["a.example", "b.example", "c.example"], ["b.example", "c.example", "d.example", "e.example"]);
    expect(diff).toEqual({ added: ["d.example", "e.example"], removed: ["a.example"] });
    const text = summarize(4, diff);
    expect(text).toContain("4 in total, 2 added, 1 removed");
    expect(text).toContain("- `d.example`");
    expect(text).toContain("**Removed**");
  });

  it("shortens long lists", () => {
    const added = Array.from({ length: 60 }, (_, i) => `d${i}.example`);
    const text = summarize(60, { added, removed: [] }, 50);
    expect(text).toContain("- and 10 more");
    expect(text).not.toContain("**Removed**");
  });
});
