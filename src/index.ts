import { DISPOSABLE_DOMAINS, FREE_DOMAINS, POPULAR_DOMAINS, ROLE_LOCAL_PARTS } from "./data";
import { parseAddress, type Reason } from "./syntax";
import { suggestDomain } from "./suggest";

export type { Reason } from "./syntax";
export { editDistance } from "./suggest";
export { DISPOSABLE_DOMAINS, FREE_DOMAINS, POPULAR_DOMAINS, ROLE_LOCAL_PARTS } from "./data";

/**
 * A set of lowercase domains to look up, such as `disposableDomains` from
 * `mailsure/disposable` or your own `Set`. Only `has` is called.
 */
export interface DomainSet {
  has(domain: string): boolean;
}

export interface CheckOptions {
  /** Accept disposable addresses (they are still flagged). Default `true`. */
  allowDisposable?: boolean;
  /** Accept role addresses such as admin@ or support@ (still flagged). Default `true`. */
  allowRole?: boolean;
  /** Accept IP address domains such as `user@[192.0.2.1]`. Default `false`. */
  allowIp?: boolean;
  /** Accept Unicode in the local part and domain (`用户@例え.jp`). Default `true`. */
  allowUnicode?: boolean;
  /** Extra domains to suggest when a user mistypes them, such as your company domain. */
  domains?: readonly string[];
  /**
   * Extra disposable domains. Subdomains match too. Pass an array, or a set
   * of lowercase domains such as the full list from `mailsure/disposable`.
   * A set only flags addresses; it does not stop typo suggestions.
   */
  disposableDomains?: readonly string[] | DomainSet;
}

export interface CheckResult {
  /** True when the address passed every check you asked for. */
  valid: boolean;
  /** The address, trimmed, with the domain lowercased. */
  email: string;
  /** The part before the @. */
  local: string;
  /** The part after the @, lowercased. */
  domain: string;
  /** Why the address is invalid. Only set when `valid` is false. */
  reason?: Reason;
  /** The full corrected address when the domain looks like a typo, such as "ana@gmail.com". */
  suggestion?: string;
  /** The domain is a known disposable (throwaway) email service. */
  disposable: boolean;
  /** The local part names a role or team (admin, support, info...) rather than a person. */
  role: boolean;
  /** The domain is a free mailbox provider (gmail.com, outlook.com...). */
  free: boolean;
}

export interface NormalizeOptions {
  /**
   * Provider-aware canonical form for finding duplicate accounts: lowercases
   * the address, removes +tags (and dots for Gmail), and maps googlemail.com
   * to gmail.com. Use it to compare addresses, not to send mail.
   */
  canonical?: boolean;
}

const DISPOSABLE = new Set(DISPOSABLE_DOMAINS);
const FREE = new Set(FREE_DOMAINS);
const POPULAR = new Set(POPULAR_DOMAINS);
const ROLES = new Set(ROLE_LOCAL_PARTS);

function lower(list: readonly string[] | undefined): string[] {
  if (!Array.isArray(list)) return [];
  const out: string[] = [];
  for (const d of list) if (typeof d === "string" && d.trim()) out.push(d.trim().toLowerCase());
  return out;
}

/** The domain part of an email address, or the input itself when it has no @. */
function domainOf(input: unknown): string {
  if (typeof input !== "string") return "";
  const s = input.trim();
  const at = s.lastIndexOf("@");
  let d = (at >= 0 ? s.slice(at + 1) : s).toLowerCase();
  if (d.endsWith(".")) d = d.slice(0, -1);
  return d;
}

function localOf(input: unknown): string {
  if (typeof input !== "string") return "";
  const s = input.trim();
  const at = s.lastIndexOf("@");
  return at > 0 ? s.slice(0, at) : "";
}

/** Caller-supplied disposable domains: a lowercased array, or a set used as is. */
interface ExtraDomains {
  list: readonly string[];
  set?: DomainSet;
}

const NO_EXTRA: ExtraDomains = { list: [] };

function isDomainSet(value: unknown): value is DomainSet {
  return typeof value === "object" && value !== null && !Array.isArray(value) && typeof (value as DomainSet).has === "function";
}

function extraDomains(value: unknown): ExtraDomains {
  return isDomainSet(value) ? { list: [], set: value } : { list: lower(value as readonly string[] | undefined) };
}

function matchesDomainList(domain: string, builtIn: Set<string>, extra: ExtraDomains): boolean {
  if (!domain || domain.length > 253) return false;
  let d = domain;
  // Check the domain and each parent domain: "x.mailinator.com" matches "mailinator.com".
  for (let i = 0; i < 127; i++) {
    if (builtIn.has(d) || extra.list.includes(d) || extra.set?.has(d) === true) return true;
    const dot = d.indexOf(".");
    if (dot < 0) return false;
    d = d.slice(dot + 1);
    if (!d.includes(".")) return false;
  }
  return false;
}

function disposableDomain(domain: string, extra: ExtraDomains = NO_EXTRA): boolean {
  return matchesDomainList(domain, DISPOSABLE, extra);
}

function roleLocal(local: string): boolean {
  if (!local) return false;
  let l = local.toLowerCase();
  const plus = l.indexOf("+");
  if (plus > 0) l = l.slice(0, plus);
  return ROLES.has(l);
}

function suggestFor(local: string, domain: string, extraProviders: readonly string[], extraDisposable: ExtraDomains): string | undefined {
  const providers = extraProviders.length ? [...POPULAR_DOMAINS, ...extraProviders] : POPULAR_DOMAINS;
  // Known domains are never "corrected". A set of disposable domains is left out on
  // purpose: the community list includes look-alikes such as gmial.com that exist to
  // catch typos, and people who type them almost always meant the real provider.
  const exactExtra: ExtraDomains = { list: extraDisposable.list };
  const exact = (d: string) =>
    POPULAR.has(d) || FREE.has(d) || extraProviders.includes(d) || disposableDomain(d, exactExtra);
  const fixed = suggestDomain(domain, providers, exact);
  return fixed ? `${local}@${fixed}` : undefined;
}

/**
 * Checks an email address: syntax, typo suggestion, disposable, role and free
 * flags. Never throws.
 */
export function check(email: unknown, options: CheckOptions = {}): CheckResult {
  try {
    return checkUnsafe(email, options ?? {});
  } catch {
    return { valid: false, email: "", local: "", domain: "", reason: "syntax", disposable: false, role: false, free: false };
  }
}

function checkUnsafe(email: unknown, options: CheckOptions): CheckResult {
  const parsed = parseAddress(email, options);
  const { local, domain } = parsed;
  const extraProviders = lower(options.domains);
  const extraDisposable = extraDomains(options.disposableDomains);

  const result: CheckResult = {
    valid: false,
    email: parsed.email,
    local,
    domain,
    disposable: disposableDomain(domain, extraDisposable),
    role: roleLocal(local),
    free: FREE.has(domain),
  };

  // Suggest a fix when the domain is valid, or broken in a way a typo explains.
  if (local && domain && (!parsed.reason || parsed.reason === "domain" || parsed.reason === "tld")) {
    const suggestion = suggestFor(local, domain, extraProviders, extraDisposable);
    if (suggestion) result.suggestion = suggestion;
  }

  if (parsed.reason) result.reason = parsed.reason;
  else if (result.disposable && options.allowDisposable === false) result.reason = "disposable";
  else if (result.role && options.allowRole === false) result.reason = "role";
  else result.valid = true;
  return result;
}

/** True when `check(email, options).valid` is true. */
export function isEmail(email: unknown, options?: CheckOptions): boolean {
  return check(email, options).valid;
}

/**
 * Returns the corrected address when the domain looks like a typo
 * ("ana@gmial.com" -> "ana@gmail.com"), otherwise undefined.
 */
export function suggest(email: unknown, options: Pick<CheckOptions, "domains" | "disposableDomains"> = {}): string | undefined {
  try {
    const local = localOf(email);
    if (!local) return undefined;
    const domain = domainOf(email);
    return suggestFor(local.trim(), domain, lower(options?.domains), extraDomains(options?.disposableDomains));
  } catch {
    return undefined;
  }
}

/** True when the address (or bare domain) belongs to a known disposable email service. */
export function isDisposable(emailOrDomain: unknown, options: Pick<CheckOptions, "disposableDomains"> = {}): boolean {
  try {
    return disposableDomain(domainOf(emailOrDomain), extraDomains(options?.disposableDomains));
  } catch {
    return false;
  }
}

/** True when the local part names a role or team (admin@, support@, noreply@...). */
export function isRole(email: unknown): boolean {
  try {
    return roleLocal(localOf(email));
  } catch {
    return false;
  }
}

/** True when the address (or bare domain) belongs to a free mailbox provider. */
export function isFree(emailOrDomain: unknown): boolean {
  try {
    return FREE.has(domainOf(emailOrDomain));
  } catch {
    return false;
  }
}

const GMAIL = new Set(["gmail.com", "googlemail.com"]);
const PLUS_TAG = new Set([
  "outlook.com", "hotmail.com", "live.com", "msn.com", "hotmail.co.uk", "live.co.uk",
  "hotmail.fr", "hotmail.de", "hotmail.it", "hotmail.es", "outlook.in", "live.in",
  "icloud.com", "me.com", "mac.com",
  "protonmail.com", "protonmail.ch", "proton.me", "pm.me",
  "fastmail.com",
]);
const YAHOO = /^(yahoo\.[a-z.]+|ymail\.com|rocketmail\.com)$/;

/**
 * Trims the address and lowercases the domain. With `canonical: true`,
 * returns a provider-aware form for spotting duplicate sign-ups. Never throws.
 */
export function normalize(email: unknown, options: NormalizeOptions = {}): string {
  try {
    if (typeof email !== "string") return "";
    const s = email.trim();
    const at = s.lastIndexOf("@");
    if (at < 0) return s;
    let local = s.slice(0, at);
    let domain = s.slice(at + 1).toLowerCase();
    if (!options?.canonical) return `${local}@${domain}`;

    if (domain.endsWith(".")) domain = domain.slice(0, -1);
    const quoted = local.startsWith('"');
    local = local.toLowerCase();
    if (quoted) return `${local}@${domain}`;

    const cut = (sep: string) => {
      const i = local.indexOf(sep);
      if (i > 0) local = local.slice(0, i);
    };
    if (GMAIL.has(domain)) {
      cut("+");
      local = local.split(".").join("");
      domain = "gmail.com";
    } else if (PLUS_TAG.has(domain)) {
      cut("+");
    } else if (YAHOO.test(domain)) {
      cut("-");
    }
    return `${local}@${domain}`;
  } catch {
    return "";
  }
}

