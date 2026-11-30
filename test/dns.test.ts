import { describe, expect, it } from "vitest";
import { checkDeliverable, hasMx, type MxResolver } from "../src/dns";

type Answer<T> = T[] | string; // a string is an error code to reject with

function dnsError(code: string): Error {
  return Object.assign(new Error(`query failed: ${code}`), { code });
}

function fakeResolver(zone: {
  mx?: Record<string, Answer<{ exchange: string; priority: number }>>;
  a?: Record<string, Answer<string>>;
  aaaa?: Record<string, Answer<string>>;
  hang?: boolean;
}): MxResolver & { calls: string[] } {
  const calls: string[] = [];
  const answer = <T>(table: Record<string, Answer<T>> | undefined, type: string, domain: string): Promise<T[]> => {
    calls.push(`${type} ${domain}`);
    if (zone.hang) return new Promise(() => {});
    const v = table?.[domain];
    if (v === undefined) return Promise.reject(dnsError(type === "MX" && !zone.a?.[domain] && !zone.aaaa?.[domain] ? "ENOTFOUND" : "ENODATA"));
    if (typeof v === "string") return Promise.reject(dnsError(v));
    return Promise.resolve(v);
  };
  return {
    calls,
    resolveMx: (d) => answer(zone.mx, "MX", d),
    resolve4: (d) => answer(zone.a, "A", d),
    resolve6: (d) => answer(zone.aaaa, "AAAA", d),
  };
}

describe("hasMx", () => {
  it("is true when MX records exist", async () => {
    const resolver = fakeResolver({ mx: { "example.com": [{ exchange: "mx.example.com", priority: 10 }] } });
    expect(await hasMx("example.com", { resolver })).toBe(true);
    expect(await hasMx("Ana@Example.com", { resolver })).toBe(true);
    expect(resolver.calls).toEqual(["MX example.com", "MX example.com"]);
  });

  it("is false for a null MX (RFC 7505)", async () => {
    const resolver = fakeResolver({
      mx: { "nomail.example": [{ exchange: "", priority: 0 }], "dot.example": [{ exchange: ".", priority: 0 }] },
      a: { "nomail.example": ["192.0.2.1"] },
    });
    expect(await hasMx("nomail.example", { resolver })).toBe(false);
    expect(await hasMx("dot.example", { resolver })).toBe(false);
  });

  it("falls back to A/AAAA records (implicit MX)", async () => {
    const v4 = fakeResolver({ mx: { "v4.example": "ENODATA" }, a: { "v4.example": ["192.0.2.1"] } });
    expect(await hasMx("v4.example", { resolver: v4 })).toBe(true);
    const v6 = fakeResolver({ mx: { "v6.example": [] }, aaaa: { "v6.example": ["2001:db8::1"] } });
    expect(await hasMx("v6.example", { resolver: v6 })).toBe(true);
  });

  it("is false when the domain does not exist or has no records", async () => {
    const resolver = fakeResolver({ mx: { "empty.example": "ENODATA" } });
    expect(await hasMx("missing.example", { resolver })).toBe(false);
    expect(await hasMx("empty.example", { resolver })).toBe(false);
  });

  it("is null when DNS fails or times out", async () => {
    const failing = fakeResolver({ mx: { "x.example": "ESERVFAIL" } });
    expect(await hasMx("x.example", { resolver: failing })).toBeNull();
    const fallbackFails = fakeResolver({ mx: { "y.example": "ENODATA" }, a: { "y.example": "ETIMEOUT" } });
    expect(await hasMx("y.example", { resolver: fallbackFails })).toBeNull();
    const start = Date.now();
    expect(await hasMx("slow.example", { resolver: fakeResolver({ hang: true }), timeout: 50 })).toBeNull();
    expect(Date.now() - start).toBeLessThan(1000);
  });

  it("is null when the resolver throws synchronously", async () => {
    const resolver: MxResolver = {
      resolveMx: () => {
        throw new Error("boom");
      },
      resolve4: async () => [],
      resolve6: async () => [],
    };
    expect(await hasMx("example.com", { resolver })).toBeNull();
  });

  it("is false for invalid domains without querying", async () => {
    const resolver = fakeResolver({});
    for (const input of ["", "localhost", "not a domain", "a@", "a@-x.com", 42 as unknown as string]) {
      expect(await hasMx(input, { resolver })).toBe(false);
    }
    expect(resolver.calls).toEqual([]);
  });

  it("queries IDN domains in punycode", async () => {
    const resolver = fakeResolver({ mx: { "xn--r8jz45g.jp": [{ exchange: "mx.example", priority: 1 }] } });
    expect(await hasMx("user@例え.jp", { resolver })).toBe(true);
  });
});

describe("checkDeliverable", () => {
  const resolver = fakeResolver({
    mx: {
      "gmail.com": [{ exchange: "gmail-smtp-in.l.google.com", priority: 5 }],
      "gmial.com": [{ exchange: "", priority: 0 }],
      "broken.example": "ESERVFAIL",
    },
  });

  it("combines check and hasMx", async () => {
    const ok = await checkDeliverable("ana@gmail.com", { resolver });
    expect(ok.valid).toBe(true);
    expect(ok.mx).toBe(true);

    const typo = await checkDeliverable("ana@gmial.com", { resolver });
    expect(typo.valid).toBe(false);
    expect(typo.reason).toBe("mx");
    expect(typo.mx).toBe(false);
    expect(typo.suggestion).toBe("ana@gmail.com");

    const nowhere = await checkDeliverable("ana@nowhere.example", { resolver });
    expect(nowhere.valid).toBe(false);
    expect(nowhere.reason).toBe("mx");
  });

  it("keeps the check result when DNS cannot tell", async () => {
    const r = await checkDeliverable("ana@broken.example", { resolver });
    expect(r.valid).toBe(true);
    expect(r.mx).toBeNull();
  });

  it("does not query DNS for invalid addresses", async () => {
    const quiet = fakeResolver({});
    const r = await checkDeliverable("not-an-email", { resolver: quiet });
    expect(r.valid).toBe(false);
    expect(r.reason).toBe("syntax");
    expect(r.mx).toBeNull();
    const ip = await checkDeliverable("a@[192.0.2.1]", { resolver: quiet, allowIp: true });
    expect(ip.valid).toBe(true);
    expect(ip.mx).toBeNull();
    expect(quiet.calls).toEqual([]);
  });

  it("passes check options through", async () => {
    const r = await checkDeliverable("ana@mailinator.com", { resolver, allowDisposable: false });
    expect(r.reason).toBe("disposable");
  });
});
