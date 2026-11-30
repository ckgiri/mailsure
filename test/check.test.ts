import { describe, expect, it } from "vitest";
import {
  check,
  editDistance,
  isDisposable,
  isEmail,
  isFree,
  isRole,
  normalize,
  suggest,
  DISPOSABLE_DOMAINS,
  FREE_DOMAINS,
  POPULAR_DOMAINS,
} from "../src/index";

describe("syntax: valid addresses", () => {
  const valid = [
    "user@example.com",
    "first.last@example.com",
    "user+tag@sub.example.co.in",
    "a@b.co",
    "x_y-z@example.io",
    "o'brien@example.ie",
    "!#$%&'*+/=?^_`{|}~-@example.org",
    "user@my-domain.com",
    "user@123.example.com",
    "user@example.xn--p1ai",
    '"john doe"@example.com',
    '"a@b"@example.com',
    '"quote\\"inside"@example.com',
    "  padded@example.com  ",
    "user@例え.jp",
    "用户@例子.广告",
    "δοκιμή@παράδειγμα.δοκιμή",
    `${"a".repeat(64)}@example.com`,
  ];
  for (const email of valid) {
    it(`accepts ${JSON.stringify(email)}`, () => {
      const r = check(email);
      expect(r.reason).toBeUndefined();
      expect(r.valid).toBe(true);
    });
  }
});

describe("syntax: invalid addresses", () => {
  const invalid: Array<[unknown, string]> = [
    ["", "empty"],
    ["   ", "empty"],
    [null, "empty"],
    [undefined, "empty"],
    [42, "empty"],
    [{}, "empty"],
    ["plainaddress", "syntax"],
    ["@example.com", "syntax"],
    ["a..b@x.com", "syntax"],
    [".a@x.com", "syntax"],
    ["a.@x.com", "syntax"],
    ["a b@x.com", "syntax"],
    ["a@b@x.com", "syntax"],
    ["a(b)@x.com", "syntax"],
    ["a,b@x.com", "syntax"],
    ['"unclosed@x.com', "syntax"],
    ['"a"b@x.com', "syntax"],
    ["a@", "domain"],
    ["a@x", "domain"],
    ["a@-x.com", "domain"],
    ["a@x-.com", "domain"],
    ["a@x..com", "domain"],
    ["a@.x.com", "domain"],
    ["a@x.com.", "domain"],
    ["a@x_y.com", "domain"],
    ["a@exa mple.com", "domain"],
    ["a@x.c", "tld"],
    ["a@x.123", "tld"],
    ["a@x.c0m", "tld"],
    [`${"a".repeat(65)}@example.com`, "too-long"],
    [`a@${"b".repeat(64)}.com`, "domain"],
    [`${"a".repeat(64)}@${"b".repeat(60)}.${"c".repeat(60)}.${"d".repeat(60)}.${"e".repeat(10)}.com`, "too-long"],
    ["a@[192.168.0.1]", "domain"],
  ];
  for (const [email, reason] of invalid) {
    it(`rejects ${JSON.stringify(email)} with ${reason}`, () => {
      const r = check(email);
      expect(r.valid).toBe(false);
      expect(r.reason).toBe(reason);
    });
  }
});

describe("syntax: options", () => {
  it("allowIp accepts address literals", () => {
    expect(isEmail("a@[192.168.0.1]", { allowIp: true })).toBe(true);
    expect(isEmail("a@[IPv6:2001:db8::1]", { allowIp: true })).toBe(true);
    expect(isEmail("a@[IPv6:::ffff:192.0.2.1]", { allowIp: true })).toBe(true);
    expect(isEmail("a@[256.1.1.1]", { allowIp: true })).toBe(false);
    expect(isEmail("a@[IPv6:1::2::3]", { allowIp: true })).toBe(false);
    expect(isEmail("a@[not-an-ip]", { allowIp: true })).toBe(false);
  });

  it("allowUnicode: false rejects Unicode", () => {
    expect(check("user@例え.jp", { allowUnicode: false }).reason).toBe("domain");
    expect(check("用户@example.com", { allowUnicode: false }).reason).toBe("syntax");
    expect(isEmail("user@example.xn--p1ai", { allowUnicode: false })).toBe(true);
  });

  it("rejects invisible and control characters", () => {
    const zwsp = String.fromCharCode(0x200b);
    const nul = String.fromCharCode(0);
    expect(isEmail(`us${zwsp}er@example.com`)).toBe(false);
    expect(isEmail(`user@exa${zwsp}mple.com`)).toBe(false);
    expect(isEmail(`user${nul}@example.com`)).toBe(false);
  });
});

describe("result shape", () => {
  it("trims and lowercases the domain only", () => {
    const r = check("  John.Doe@Example.COM ");
    expect(r).toEqual({
      valid: true,
      email: "John.Doe@example.com",
      local: "John.Doe",
      domain: "example.com",
      disposable: false,
      role: false,
      free: false,
    });
  });

  it("includes a suggestion and stays valid", () => {
    const r = check("ana@gmial.com");
    expect(r.valid).toBe(true);
    expect(r.suggestion).toBe("ana@gmail.com");
  });
});

describe("typo suggestions", () => {
  const cases: Array<[string, string]> = [
    ["ana@gmial.com", "ana@gmail.com"],
    ["ana@gmai.com", "ana@gmail.com"],
    ["ana@gamil.com", "ana@gmail.com"],
    ["ana@gmaill.com", "ana@gmail.com"],
    ["ana@gnail.com", "ana@gmail.com"],
    ["ana@hotmial.com", "ana@hotmail.com"],
    ["ana@yaho.com", "ana@yahoo.com"],
    ["ana@outlok.com", "ana@outlook.com"],
    ["ana@gmail.con", "ana@gmail.com"],
    ["ana@gmail.cmo", "ana@gmail.com"],
    ["ana@gmail.co", "ana@gmail.com"],
    ["ana@gmail.cm", "ana@gmail.com"],
    ["ana@gmail.c", "ana@gmail.com"],
    ["ana@gmial.con", "ana@gmail.com"],
    ["ana@yahoo.co.on", "ana@yahoo.co.in"],
    ["ana@yahoo.co.ni", "ana@yahoo.co.in"],
    ["ana@yaho.co.in", "ana@yahoo.co.in"],
    ["ana@rediffmal.com", "ana@rediffmail.com"],
    ["ana@rediffmail.con", "ana@rediffmail.com"],
    ["ana@icloud.co", "ana@icloud.com"],
    ["ana@zohomail.ni", "ana@zohomail.in"],
    ["ana@gmail", "ana@gmail.com"],
    ["ana@gmailcom", "ana@gmail.com"],
    ["ana@hotmailcom", "ana@hotmail.com"],
    ["ana@mycompany.con", "ana@mycompany.com"],
    ["ana@mycompany.ogr", "ana@mycompany.org"],
    ["ana@mycompany.nte", "ana@mycompany.net"],
    ["Ana.Lee@GMIAL.com", "Ana.Lee@gmail.com"],
  ];
  for (const [input, expected] of cases) {
    it(`${input} -> ${expected}`, () => {
      expect(suggest(input)).toBe(expected);
      expect(check(input).suggestion).toBe(expected);
    });
  }

  const noSuggestion = [
    "ana@gmail.com",
    "ana@yahoo.co.in",
    "ana@example.com",
    "ana@example.co",
    "ana@example.co.in",
    "ana@mycompany.com",
    "ana@gmailx-corp.com",
    "ana@acme.io",
    "ana@google.com",
    "ana@email.com",
    "ana@ymail.com",
    "ana@hotmail.co.uk",
    "ana@hotmail.de",
    "ana@hotmail.ca",
    "ana@yahoo.fr",
    "ana@gmx.net",
    "ana@web.de",
    "ana@iitb.ac.in",
    "ana@mail.gmail.com",
    "ana@mailinator.com",
    "ana@company.xyz",
    "ana@uni.edu",
  ];
  for (const input of noSuggestion) {
    it(`no suggestion for ${input}`, () => {
      expect(suggest(input)).toBeUndefined();
      expect(check(input).suggestion).toBeUndefined();
    });
  }

  it("suggests the caller's own domains", () => {
    expect(suggest("ana@acmecorp.cmo")).toBe("ana@acmecorp.com");
    expect(suggest("ana@acmecrop.com")).toBeUndefined();
    expect(suggest("ana@acmecrop.com", { domains: ["acmecorp.com"] })).toBe("ana@acmecorp.com");
    expect(check("ana@acmecrop.com", { domains: ["AcmeCorp.com"] }).suggestion).toBe("ana@acmecorp.com");
    expect(suggest("ana@acmecorp.com", { domains: ["acmecorp.com"] })).toBeUndefined();
  });

  it("returns undefined for odd input", () => {
    expect(suggest("")).toBeUndefined();
    expect(suggest("no-at-sign")).toBeUndefined();
    expect(suggest(null)).toBeUndefined();
    expect(suggest(123)).toBeUndefined();
    expect(suggest("@gmial.com")).toBeUndefined();
  });
});

describe("editDistance", () => {
  it("counts swaps as one edit", () => {
    expect(editDistance("gmail", "gmial")).toBe(1);
    expect(editDistance("gmail", "gamil")).toBe(1);
    expect(editDistance("gmail", "gmail")).toBe(0);
    expect(editDistance("", "abc")).toBe(3);
    expect(editDistance("kitten", "sitting")).toBe(3);
    expect(editDistance("abcdef", "uvwxyz", 2)).toBe(3);
  });
});

describe("disposable", () => {
  it("flags known disposable domains", () => {
    expect(isDisposable("a@mailinator.com")).toBe(true);
    expect(isDisposable("yopmail.com")).toBe(true);
    expect(isDisposable("A@GuerrillaMail.com")).toBe(true);
    expect(isDisposable("a@gmail.com")).toBe(false);
    expect(isDisposable("a@notmailinator.co")).toBe(false);
  });

  it("matches subdomains but not lookalikes", () => {
    expect(isDisposable("a@inbox.mailinator.com")).toBe(true);
    expect(isDisposable("a@x.y.10minutemail.com")).toBe(true);
    expect(isDisposable("a@mymailinator.com")).toBe(false);
    expect(isDisposable("a@mailinator.com.example.org")).toBe(false);
  });

  it("accepts extra domains", () => {
    expect(isDisposable("a@burner.example", { disposableDomains: ["burner.example"] })).toBe(true);
    expect(isDisposable("a@x.burner.example", { disposableDomains: ["Burner.Example"] })).toBe(true);
    expect(check("a@burner.example", { disposableDomains: ["burner.example"] }).disposable).toBe(true);
  });

  it("is valid by default and invalid with allowDisposable: false", () => {
    const loose = check("a@mailinator.com");
    expect(loose.valid).toBe(true);
    expect(loose.disposable).toBe(true);
    const strict = check("a@mailinator.com", { allowDisposable: false });
    expect(strict.valid).toBe(false);
    expect(strict.reason).toBe("disposable");
  });

  it("keeps the built-in list clean", () => {
    expect(DISPOSABLE_DOMAINS.length).toBeGreaterThanOrEqual(150);
    for (const d of DISPOSABLE_DOMAINS) {
      expect(d).toBe(d.toLowerCase());
      expect(isEmail(`a@${d}`)).toBe(true);
      expect(FREE_DOMAINS).not.toContain(d);
    }
    expect(new Set(DISPOSABLE_DOMAINS).size).toBe(DISPOSABLE_DOMAINS.length);
  });
});

describe("role addresses", () => {
  it("flags role local parts", () => {
    for (const l of ["admin", "Info", "SUPPORT", "noreply", "no-reply", "postmaster", "sales+leads", "hr", "careers"]) {
      expect(isRole(`${l}@example.com`)).toBe(true);
    }
    for (const l of ["ana", "info.ana", "adminx", "john.smith"]) {
      expect(isRole(`${l}@example.com`)).toBe(false);
    }
    expect(isRole("not an email")).toBe(false);
  });

  it("is valid by default and invalid with allowRole: false", () => {
    expect(check("admin@example.com").valid).toBe(true);
    expect(check("admin@example.com").role).toBe(true);
    const strict = check("admin@example.com", { allowRole: false });
    expect(strict.valid).toBe(false);
    expect(strict.reason).toBe("role");
  });

  it("reports syntax errors before list checks", () => {
    expect(check("admin@@mailinator.com", { allowRole: false, allowDisposable: false }).reason).toBe("syntax");
  });
});

describe("free providers", () => {
  it("flags free mailbox providers", () => {
    expect(isFree("a@gmail.com")).toBe(true);
    expect(isFree("a@Yahoo.Co.In")).toBe(true);
    expect(isFree("rediffmail.com")).toBe(true);
    expect(isFree("a@example.com")).toBe(false);
    expect(check("a@outlook.com").free).toBe(true);
    expect(isFree(undefined)).toBe(false);
  });

  it("keeps the popular list unique and valid", () => {
    expect(new Set(POPULAR_DOMAINS).size).toBe(POPULAR_DOMAINS.length);
    expect(new Set(FREE_DOMAINS).size).toBe(FREE_DOMAINS.length);
    for (const d of POPULAR_DOMAINS) {
      expect(isEmail(`a@${d}`)).toBe(true);
      expect(suggest(`a@${d}`)).toBeUndefined();
    }
  });
});

describe("normalize", () => {
  it("trims and lowercases the domain by default", () => {
    expect(normalize("  John.Doe+x@GMAIL.com ")).toBe("John.Doe+x@gmail.com");
    expect(normalize("no-at-sign")).toBe("no-at-sign");
    expect(normalize(null)).toBe("");
  });

  it("canonical: gmail removes dots and tags", () => {
    expect(normalize("John.Doe+news@Gmail.com", { canonical: true })).toBe("johndoe@gmail.com");
    expect(normalize("j.o.h.n@googlemail.com", { canonical: true })).toBe("john@gmail.com");
  });

  it("canonical: removes +tags for Outlook, iCloud, Proton and Fastmail", () => {
    expect(normalize("Ana+shop@outlook.com", { canonical: true })).toBe("ana@outlook.com");
    expect(normalize("ana+x@hotmail.com", { canonical: true })).toBe("ana@hotmail.com");
    expect(normalize("ana+x@live.com", { canonical: true })).toBe("ana@live.com");
    expect(normalize("ana+x@icloud.com", { canonical: true })).toBe("ana@icloud.com");
    expect(normalize("ana+x@proton.me", { canonical: true })).toBe("ana@proton.me");
    expect(normalize("ana+x@fastmail.com", { canonical: true })).toBe("ana@fastmail.com");
    expect(normalize("a.n.a+x@outlook.com", { canonical: true })).toBe("a.n.a@outlook.com");
  });

  it("canonical: Yahoo uses -tags", () => {
    expect(normalize("ana-shop@yahoo.com", { canonical: true })).toBe("ana@yahoo.com");
    expect(normalize("ana-shop@yahoo.co.in", { canonical: true })).toBe("ana@yahoo.co.in");
    expect(normalize("ana+shop@yahoo.com", { canonical: true })).toBe("ana+shop@yahoo.com");
  });

  it("canonical: other domains are only lowercased", () => {
    expect(normalize("Ana.Lee+x@Example.com", { canonical: true })).toBe("ana.lee+x@example.com");
    expect(normalize('"A B"@Example.com', { canonical: true })).toBe('"a b"@example.com');
  });

  it("canonical forms match for duplicates", () => {
    const a = normalize("JohnDoe@gmail.com", { canonical: true });
    const b = normalize("john.doe+promo@googlemail.com", { canonical: true });
    expect(a).toBe(b);
  });
});

describe("robustness", () => {
  it("never throws on odd input", () => {
    const inputs: unknown[] = [undefined, null, 0, NaN, {}, [], Symbol("x"), () => 1, "@", "@@", '"', '"@', "\\", "a@[", "a@[]", "a@.", ".@."];
    for (const input of inputs) {
      expect(() => check(input)).not.toThrow();
      expect(() => suggest(input)).not.toThrow();
      expect(() => normalize(input, { canonical: true })).not.toThrow();
      expect(() => isDisposable(input)).not.toThrow();
      expect(() => isRole(input)).not.toThrow();
      expect(() => isFree(input)).not.toThrow();
      expect(() => check(input, { domains: null as never, disposableDomains: 5 as never })).not.toThrow();
    }
  });

  it("handles hostile input in linear time", () => {
    const hostile = [
      "a".repeat(200_000),
      `${"a.".repeat(50_000)}@x.com`,
      `${"a".repeat(100_000)}@${"b".repeat(100_000)}.com`,
      `"${"\\".repeat(100_000)}`,
      `${"@".repeat(100_000)}`,
      `a@${"-a".repeat(100_000)}.com`,
      `a@${"a.".repeat(100_000)}`,
      `${"a".repeat(60)}@${"g".repeat(60)}.${"c".repeat(60)}`,
      `a@${"xn--".repeat(50_000)}`,
    ];
    const start = performance.now();
    for (const h of hostile) {
      check(h);
      suggest(h);
      normalize(h, { canonical: true });
      isDisposable(h);
    }
    expect(performance.now() - start).toBeLessThan(500);
  });

  it("checks many addresses quickly", () => {
    const start = performance.now();
    for (let i = 0; i < 10_000; i++) check(`user${i}@gmial${i % 7}.com`);
    expect(performance.now() - start).toBeLessThan(2000);
  });
});
