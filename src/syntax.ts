/** Why an address was rejected. */
export type Reason =
  | "empty"
  | "syntax"
  | "too-long"
  | "domain"
  | "tld"
  | "disposable"
  | "role"
  | "mx";

export interface ParsedAddress {
  /** Trimmed address with the domain lowercased. */
  email: string;
  local: string;
  domain: string;
  /** Set when the syntax is invalid. */
  reason?: Reason;
}

export interface SyntaxOptions {
  allowIp?: boolean;
  allowUnicode?: boolean;
}

const MAX_TOTAL = 254;
const MAX_LOCAL = 64;
const MAX_DOMAIN = 253;
const MAX_LABEL = 63;

const ATOM_SPECIALS = "!#$%&'*+/=?^_`{|}~-";

// Single character classes: linear by construction.
const UNICODE_WORD = /[\p{L}\p{M}\p{N}]/u;
const ALPHA_ONLY = /^[a-z]+$/;
const UNICODE_LETTERS = /^[\p{L}\p{M}]+$/u;

function isAsciiAlnum(c: number): boolean {
  return (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
}

/** UTF-8 byte length, which is what the RFC length limits count. */
export function utf8Length(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff) {
      n += 4;
      i++;
    } else n += 3;
  }
  return n;
}

function validDotAtom(local: string, unicode: boolean): boolean {
  if (local.length === 0) return false;
  let prevDot = true; // a leading dot is not allowed
  for (const ch of local) {
    const c = ch.codePointAt(0)!;
    if (ch === ".") {
      if (prevDot) return false;
      prevDot = true;
      continue;
    }
    prevDot = false;
    if (c < 0x80) {
      if (isAsciiAlnum(c) || ATOM_SPECIALS.includes(ch)) continue;
      return false;
    }
    if (!unicode || !UNICODE_WORD.test(ch)) return false;
  }
  return !prevDot; // no trailing dot
}

function validQuotedContent(content: string, unicode: boolean): boolean {
  for (let i = 0; i < content.length; i++) {
    const c = content.charCodeAt(i);
    if (c === 92) {
      // backslash escape: next char must be printable ASCII, space or tab
      const n = content.charCodeAt(i + 1);
      if (!(n === 9 || (n >= 32 && n <= 126))) return false;
      i++;
      continue;
    }
    if (c === 34) return false; // unescaped quote
    if (c === 32 || c === 9) continue;
    if (c < 32 || c === 127) return false;
    if (c >= 0x80) {
      if (!unicode) return false;
      if (c >= 0x80 && c <= 0x9f) return false;
    }
  }
  return true;
}

function validIpv4(s: string): boolean {
  const parts = s.split(".");
  if (parts.length !== 4) return false;
  for (const p of parts) {
    if (p.length === 0 || p.length > 3) return false;
    for (let i = 0; i < p.length; i++) {
      const c = p.charCodeAt(i);
      if (c < 48 || c > 57) return false;
    }
    if (p.length > 1 && p[0] === "0") return false;
    if (Number(p) > 255) return false;
  }
  return true;
}

function validHexGroups(groups: string[]): boolean {
  for (const g of groups) {
    if (g.length === 0 || g.length > 4) return false;
    for (let i = 0; i < g.length; i++) {
      const c = g.charCodeAt(i);
      const hex = (c >= 48 && c <= 57) || (c >= 97 && c <= 102) || (c >= 65 && c <= 70);
      if (!hex) return false;
    }
  }
  return true;
}

function validIpv6(input: string): boolean {
  if (input.length < 2 || input.length > 45) return false;
  let s = input;
  const lastColon = s.lastIndexOf(":");
  if (lastColon < 0) return false;
  const tail = s.slice(lastColon + 1);
  if (tail.includes(".")) {
    if (!validIpv4(tail)) return false;
    s = s.slice(0, lastColon + 1) + "0:0"; // an IPv4 tail counts as two groups
  }
  const halves = s.split("::");
  if (halves.length > 2) return false;
  if (halves.length === 2) {
    const left = halves[0] === "" ? [] : halves[0]!.split(":");
    const right = halves[1] === "" ? [] : halves[1]!.split(":");
    return validHexGroups(left) && validHexGroups(right) && left.length + right.length <= 7;
  }
  const groups = s.split(":");
  return groups.length === 8 && validHexGroups(groups);
}

function validAddressLiteral(domain: string): boolean {
  const inner = domain.slice(1, -1);
  if (/^ipv6:/i.test(inner)) return validIpv6(inner.slice(5));
  return validIpv4(inner);
}

function validLabel(label: string, unicode: boolean): boolean {
  if (label.length === 0 || label.length > MAX_LABEL) return false;
  if (label[0] === "-" || label[label.length - 1] === "-") return false;
  for (const ch of label) {
    const c = ch.codePointAt(0)!;
    if (c < 0x80) {
      if (isAsciiAlnum(c) || ch === "-") continue;
      return false;
    }
    if (!unicode || !UNICODE_WORD.test(ch)) return false;
  }
  return true;
}

function validTld(tld: string, unicode: boolean): boolean {
  if (tld.startsWith("xn--")) return tld.length > 4;
  if (ALPHA_ONLY.test(tld)) return tld.length >= 2;
  return unicode && UNICODE_LETTERS.test(tld) && tld.length >= 2;
}

/** Splits and checks an address. Never throws. */
export function parseAddress(input: unknown, options: SyntaxOptions = {}): ParsedAddress {
  if (typeof input !== "string") return { email: "", local: "", domain: "", reason: "empty" };
  const s = input.trim();
  if (s.length === 0) return { email: "", local: "", domain: "", reason: "empty" };
  const unicode = options.allowUnicode !== false;

  // Cheap guard before any further work on huge input.
  if (s.length > MAX_TOTAL * 4) return { email: s, local: "", domain: "", reason: "too-long" };

  let local: string;
  let domain: string;
  let quoted = false;

  if (s[0] === '"') {
    let i = 1;
    let closed = -1;
    while (i < s.length) {
      const c = s[i];
      if (c === "\\") {
        i += 2;
        continue;
      }
      if (c === '"') {
        closed = i;
        break;
      }
      i++;
    }
    if (closed < 0 || s[closed + 1] !== "@") return { email: s, local: "", domain: "", reason: "syntax" };
    local = s.slice(0, closed + 1);
    domain = s.slice(closed + 2);
    quoted = true;
  } else {
    const at = s.indexOf("@");
    if (at < 0) return { email: s, local: "", domain: "", reason: "syntax" };
    local = s.slice(0, at);
    domain = s.slice(at + 1);
  }

  const literal = domain.length > 2 && domain[0] === "[" && domain[domain.length - 1] === "]";
  if (!literal) domain = domain.toLowerCase();
  const email = `${local}@${domain}`;
  const base = { email, local, domain };

  if (domain.includes("@")) return { ...base, reason: "syntax" };
  if (local.length === 0) return { ...base, reason: "syntax" };
  if (utf8Length(email) > MAX_TOTAL || utf8Length(local) > MAX_LOCAL) return { ...base, reason: "too-long" };

  const localOk = quoted ? validQuotedContent(local.slice(1, -1), unicode) : validDotAtom(local, unicode);
  if (!localOk) return { ...base, reason: "syntax" };

  if (domain.length === 0) return { ...base, reason: "domain" };
  if (literal) {
    return options.allowIp === true && validAddressLiteral(domain) ? base : { ...base, reason: "domain" };
  }
  if (utf8Length(domain) > MAX_DOMAIN) return { ...base, reason: "too-long" };

  const labels = domain.split(".");
  for (const label of labels) {
    if (!validLabel(label, unicode)) return { ...base, reason: "domain" };
  }
  if (labels.length < 2) return { ...base, reason: "domain" };
  if (!validTld(labels[labels.length - 1]!, unicode)) return { ...base, reason: "tld" };
  return base;
}
