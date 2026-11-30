export declare const SOURCE_REPO: string;
export declare const SOURCE_URL: string;
export declare const MIN_DOMAINS: number;
export declare function isDomain(domain: string): boolean;
export declare function parseBlocklist(text: string): { domains: string[]; skipped: string[] };
export declare function renderModule(domains: readonly string[]): string;
export declare function readModule(source: string): string[];
export declare function diffLists(
  before: readonly string[],
  after: readonly string[],
): { added: string[]; removed: string[] };
export declare function summarize(total: number, diff: { added: string[]; removed: string[] }, limit?: number): string;
