import { DISPOSABLE_DOMAINS } from "./data";
import { COMMUNITY_DISPOSABLE } from "./disposable-list";
import { isDisposable as isListed, type DomainSet } from "./index";

let all: Set<string> | undefined;

/** Builds the full set on first use, so importing this module costs almost nothing. */
function load(): Set<string> {
  if (!all) {
    all = new Set(DISPOSABLE_DOMAINS);
    for (const line of COMMUNITY_DISPOSABLE.split("\n")) {
      const d = line.trim();
      if (d) all.add(d);
    }
  }
  return all;
}

/** A read-only set of lowercase domains. */
export interface DisposableDomainSet extends DomainSet {
  readonly size: number;
  [Symbol.iterator](): IterableIterator<string>;
}

/**
 * The full list of disposable email domains: the community-maintained list
 * from github.com/disposable-email-domains (CC0 1.0) plus mailsure's own
 * additions. Pass it to the main API as `disposableDomains`:
 *
 *     check(email, { disposableDomains, allowDisposable: false })
 *
 * `has` matches exact domains; `check` and `isDisposable` also match subdomains.
 */
export const disposableDomains: DisposableDomainSet = {
  has(domain: string): boolean {
    return typeof domain === "string" && load().has(domain);
  },
  get size(): number {
    return load().size;
  },
  [Symbol.iterator](): IterableIterator<string> {
    return load().values();
  },
};

/**
 * True when the address (or bare domain) belongs to a disposable email service
 * on the full list, subdomains included. Never throws.
 */
export function isDisposable(emailOrDomain: unknown): boolean {
  return isListed(emailOrDomain, { disposableDomains });
}
