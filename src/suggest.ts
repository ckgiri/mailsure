import { POPULAR_DOMAINS, SECOND_LEVEL_LABELS, TLD_TYPOS, TWO_LEVEL_SUFFIXES } from "./data";

/**
 * Damerau-Levenshtein distance (optimal string alignment): insertions,
 * deletions, substitutions and swaps of two neighbouring characters each
 * cost 1. Returns `max + 1` early once the distance must exceed `max`.
 */
export function editDistance(a: string, b: string, max = Infinity): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const n = a.length;
  const m = b.length;
  if (n === 0) return m;
  if (m === 0) return n;
  let prev2 = new Array<number>(m + 1).fill(0);
  let prev = new Array<number>(m + 1);
  let cur = new Array<number>(m + 1);
  for (let j = 0; j <= m; j++) prev[j] = j;
  for (let i = 1; i <= n; i++) {
    cur[0] = i;
    let rowMin = i;
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, prev2[j - 2]! + 1);
      }
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    const t = prev2;
    prev2 = prev;
    prev = cur;
    cur = t;
  }
  return prev[m]!;
}

const TWO_LEVEL = new Set(TWO_LEVEL_SUFFIXES);
const SECOND_LEVEL = new Set(SECOND_LEVEL_LABELS);

/** Splits "mail.yahoo.co.in" into name "mail.yahoo" and suffix "co.in". */
export function splitDomain(domain: string): { name: string; suffix: string } {
  const labels = domain.split(".");
  if (labels.length < 2) return { name: domain, suffix: "" };
  if (labels.length >= 3) {
    const last2 = labels.slice(-2).join(".");
    if (TWO_LEVEL.has(last2) || SECOND_LEVEL.has(labels[labels.length - 2]!)) {
      return { name: labels.slice(0, -2).join("."), suffix: last2 };
    }
  }
  return { name: labels.slice(0, -1).join("."), suffix: labels[labels.length - 1]! };
}

/** How many edits we accept in a provider's name, by the length of what was typed. */
function nameBudget(length: number): number {
  if (length <= 3) return 0;
  if (length <= 5) return 1;
  return 2;
}

interface Known {
  domain: string;
  name: string;
  suffix: string;
  flat: string;
}

const cache = new Map<string, Known>();
function known(domain: string): Known {
  let k = cache.get(domain);
  if (!k) {
    const { name, suffix } = splitDomain(domain);
    k = { domain, name, suffix, flat: domain.split(".").join("") };
    if (cache.size < 1000) cache.set(domain, k);
  }
  return k;
}

const MAX_FUZZY_LENGTH = 64;

/**
 * Suggests a corrected domain, or undefined when the domain looks fine.
 * `exact` holds domains that are never corrected (known providers, free
 * and disposable domains, and the caller's own list).
 */
export function suggestDomain(
  domain: string,
  providers: readonly string[],
  exact: (domain: string) => boolean,
): string | undefined {
  if (!domain || domain.length > 253 || exact(domain)) return undefined;
  const list = providers.map(known);

  // Single label: "gmail", "gmailcom", "gmial".
  if (!domain.includes(".")) {
    if (domain.length > MAX_FUZZY_LENGTH) return undefined;
    const budget = nameBudget(domain.length);
    let best: Known | undefined;
    let bestScore = Infinity;
    for (const k of list) {
      if (k.name.includes(".")) continue;
      const score = Math.min(editDistance(domain, k.name, budget), editDistance(domain, k.flat, budget));
      if (score <= budget && score < bestScore) {
        best = k;
        bestScore = score;
      }
    }
    return best?.domain;
  }

  const { name, suffix } = splitDomain(domain);
  const fixedSuffix = TLD_TYPOS[suffix] ?? suffix;
  const badTld = !/^[a-z]{2,}$/.test(suffix.split(".").pop() ?? "") && !suffix.startsWith("xn--");

  // Close to a known provider: "gmial.com", "gmail.co", "yahoo.co.on".
  if (!name.includes(".") && name.length <= MAX_FUZZY_LENGTH) {
    const budget = nameBudget(name.length);
    let best: Known | undefined;
    let bestScore = Infinity;
    for (const k of list) {
      if (k.name.includes(".")) continue;
      const dName = editDistance(name, k.name, budget);
      if (dName > budget) continue;
      const dSuffix = fixedSuffix === k.suffix ? (suffix === k.suffix ? 0 : 1) : editDistance(suffix, k.suffix, 2);
      // One edit in the suffix, or two when the suffix is not a valid TLD at all ("gmail.c").
      const suffixBudget = dName === 0 && badTld ? 2 : 1;
      if (dSuffix > suffixBudget || dName + dSuffix > 2) continue;
      const score = dName + dSuffix;
      if (score > 0 && score < bestScore) {
        best = k;
        bestScore = score;
      }
    }
    if (best) return best.domain;
  }

  // A TLD that does not exist: "mycompany.con" -> "mycompany.com".
  if (fixedSuffix !== suffix) {
    const fixed = `${name}.${fixedSuffix}`;
    return fixed === domain ? undefined : fixed;
  }
  return undefined;
}

export const DEFAULT_PROVIDERS = POPULAR_DOMAINS;
