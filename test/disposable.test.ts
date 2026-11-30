import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { check, isDisposable as isListed, isEmail, suggest, DISPOSABLE_DOMAINS, FREE_DOMAINS, POPULAR_DOMAINS } from "../src/index";
import { disposableDomains, isDisposable } from "../src/disposable";
import { COMMUNITY_DISPOSABLE } from "../src/disposable-list";
import { isDomain, readModule } from "../scripts/update-disposable.mjs";

const community = COMMUNITY_DISPOSABLE.split("\n").filter(Boolean);

/** True when the domain or any parent domain is on the full list. */
function listedOrParent(domain: string): string | undefined {
  let d = domain;
  while (d.includes(".")) {
    if (disposableDomains.has(d)) return d;
    d = d.slice(d.indexOf(".") + 1);
  }
  return undefined;
}

describe("full disposable list (mailsure/disposable)", () => {
  it("is large, clean, sorted and unique", () => {
    expect(community.length).toBeGreaterThan(5000);
    const sorted = [...community].sort();
    expect(community).toEqual(sorted);
    expect(new Set(community).size).toBe(community.length);
    for (const d of community) {
      expect(isDomain(d), d).toBe(true);
    }
  });

  it("merges mailsure's own additions", () => {
    for (const d of DISPOSABLE_DOMAINS) expect(disposableDomains.has(d), d).toBe(true);
    expect(disposableDomains.size).toBe(new Set([...community, ...DISPOSABLE_DOMAINS]).size);
    expect([...disposableDomains].length).toBe(disposableDomains.size);
  });

  it("never flags a free or popular provider", () => {
    for (const d of [...POPULAR_DOMAINS, ...FREE_DOMAINS]) {
      expect(listedOrParent(d), d).toBeUndefined();
      expect(isDisposable(`a@${d}`), d).toBe(false);
    }
  });

  it("flags community domains and their subdomains", () => {
    const first = community[0]!;
    const last = community[community.length - 1]!;
    expect(isDisposable(`a@${first}`)).toBe(true);
    expect(isDisposable(last)).toBe(true);
    expect(isDisposable(`a@inbox.${first}`)).toBe(true);
    expect(isDisposable("a@MAILINATOR.com")).toBe(true);
    expect(isDisposable("a@example.com")).toBe(false);
    expect(isDisposable(`a@${first}.example.org`)).toBe(false);
  });

  it("has() matches exact lowercase domains only", () => {
    expect(disposableDomains.has("mailinator.com")).toBe(true);
    expect(disposableDomains.has("inbox.mailinator.com")).toBe(false);
    expect(disposableDomains.has(42 as never)).toBe(false);
  });

  it("never throws", () => {
    for (const input of [null, undefined, 42, {}, [], "", "@", "a@", `a@${"x.".repeat(200)}com`]) {
      expect(() => isDisposable(input)).not.toThrow();
      expect(isDisposable(input)).toBe(false);
    }
  });

  it("the generated module and the update script read the same list", () => {
    const source = readFileSync(new URL("../src/disposable-list.ts", import.meta.url), "utf8");
    expect(readModule(source)).toEqual(community);
  });
});

describe("disposableDomains option with a set", () => {
  it("flags addresses through check and isDisposable", () => {
    const first = community[0]!;
    expect(check(`a@${first}`, { disposableDomains }).disposable).toBe(true);
    const strict = check(`a@x.${first}`, { disposableDomains, allowDisposable: false });
    expect(strict.valid).toBe(false);
    expect(strict.reason).toBe("disposable");
    expect(isListed(`a@${first}`, { disposableDomains })).toBe(true);
    expect(isEmail("a@gmail.com", { disposableDomains, allowDisposable: false })).toBe(true);
  });

  it("accepts any object with has()", () => {
    const mine = new Set(["burner.example"]);
    expect(isListed("a@x.burner.example", { disposableDomains: mine })).toBe(true);
    expect(isListed("a@example.com", { disposableDomains: mine })).toBe(false);
    expect(check("a@burner.example", { disposableDomains: { has: (d) => d === "burner.example" } }).disposable).toBe(true);
  });

  it("does not stop typo suggestions for look-alike domains", () => {
    const lookalikes = new Set(["gmial.com"]);
    const r = check("ana@gmial.com", { disposableDomains: lookalikes });
    expect(r.disposable).toBe(true);
    expect(r.suggestion).toBe("ana@gmail.com");
    expect(suggest("ana@gmial.com", { disposableDomains: lookalikes })).toBe("ana@gmail.com");
    // An array still marks the domain as known, as in 1.0.
    expect(suggest("ana@gmial.com", { disposableDomains: ["gmial.com"] })).toBeUndefined();
  });

  it("survives a set that throws", () => {
    const broken = { has: () => { throw new Error("boom"); } };
    expect(() => check("a@example.com", { disposableDomains: broken })).not.toThrow();
    expect(isListed("a@example.com", { disposableDomains: broken })).toBe(false);
  });
});
