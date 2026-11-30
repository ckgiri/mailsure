import { Resolver } from "node:dns/promises";
import { domainToASCII } from "node:url";
import { check, type CheckOptions, type CheckResult } from "./index";

/** The DNS lookups hasMx needs. Pass your own to test or to use a custom DNS server. */
export interface MxResolver {
  resolveMx(domain: string): Promise<Array<{ exchange: string; priority: number }>>;
  resolve4(domain: string): Promise<string[]>;
  resolve6(domain: string): Promise<string[]>;
}

export interface MxOptions {
  /** Milliseconds to wait for DNS before giving up. Default 5000. */
  timeout?: number;
  /** Custom resolver. Defaults to a `node:dns/promises` Resolver. */
  resolver?: MxResolver;
}

export interface DeliverableResult extends CheckResult {
  /**
   * true: the domain accepts mail (MX records, or an A/AAAA record).
   * false: it cannot receive mail (no such domain, null MX, no records).
   * null: DNS did not answer in time or failed, so we don't know.
   */
  mx: boolean | null;
}

const TIMED_OUT = Symbol("timeout");

/** Error codes that mean "this name definitely has no such records". */
const NO_RECORDS = new Set(["ENOTFOUND", "ENODATA", "NXDOMAIN", "ENONAME"]);

function codeOf(error: unknown): string {
  return typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : "";
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | typeof TIMED_OUT> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(() => resolve(TIMED_OUT), ms);
    (timer as { unref?: () => void }).unref?.();
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function domainFrom(input: string): string {
  const s = input.trim();
  let d = s.slice(s.lastIndexOf("@") + 1).toLowerCase();
  if (d.endsWith(".")) d = d.slice(0, -1);
  if (!d || d.length > 253 || d.startsWith("[")) return "";
  // Must look like a hostname: at least two labels, no spaces.
  if (!check(`x@${d}`).valid) return "";
  return domainToASCII(d);
}

type Lookup = "yes" | "no" | "unknown";

async function lookup<T>(run: () => Promise<T[]>, ms: number): Promise<{ state: Lookup; records: T[] }> {
  try {
    const r = await withTimeout(run(), ms);
    if (r === TIMED_OUT) return { state: "unknown", records: [] };
    return { state: r.length > 0 ? "yes" : "no", records: r };
  } catch (error) {
    return { state: NO_RECORDS.has(codeOf(error)) ? "no" : "unknown", records: [] };
  }
}

/**
 * Checks whether a domain (or the domain of an address) can receive email:
 * MX records, or an A/AAAA record as RFC 5321's implicit MX. A null MX
 * (RFC 7505) means no mail. Resolves true, false, or null when DNS failed or
 * timed out. Never throws.
 */
export async function hasMx(domainOrEmail: string, options: MxOptions = {}): Promise<boolean | null> {
  try {
    if (typeof domainOrEmail !== "string") return false;
    const domain = domainFrom(domainOrEmail);
    if (!domain) return false;
    const timeout = typeof options.timeout === "number" && options.timeout > 0 ? options.timeout : 5000;
    const resolver: MxResolver = options.resolver ?? new Resolver({ timeout, tries: 2 });

    const mx = await lookup(() => resolver.resolveMx(domain), timeout);
    if (mx.state === "yes") {
      const real = mx.records.filter((r) => r && typeof r.exchange === "string" && r.exchange !== "" && r.exchange !== ".");
      return real.length > 0;
    }
    if (mx.state === "unknown") return null;

    // No MX: fall back to the implicit MX (the domain's own address).
    const [a, aaaa] = await Promise.all([
      lookup(() => resolver.resolve4(domain), timeout),
      lookup(() => resolver.resolve6(domain), timeout),
    ]);
    if (a.state === "yes" || aaaa.state === "yes") return true;
    if (a.state === "unknown" || aaaa.state === "unknown") return null;
    return false;
  } catch {
    return null;
  }
}

/**
 * Runs `check` and, when the address is valid, `hasMx` on its domain. When the
 * domain can't receive mail, `valid` is false with reason "mx". When DNS can't
 * tell (`mx: null`), `valid` keeps the result of `check`. Never throws.
 */
export async function checkDeliverable(
  email: unknown,
  options: CheckOptions & MxOptions = {},
): Promise<DeliverableResult> {
  const result = check(email, options);
  if (!result.valid) return { ...result, mx: null };
  // IP address domains have no DNS records to look up.
  if (result.domain.startsWith("[")) return { ...result, mx: null };
  const mx = await hasMx(result.domain, options);
  if (mx === false) return { ...result, valid: false, reason: "mx", mx };
  return { ...result, mx };
}
