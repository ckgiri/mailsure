import { check, type CheckOptions, type CheckResult } from "./index";

/** Debounced `check` for inputs that change on every keystroke. */
export interface EmailChecker {
  /** Checks `value` after the delay, cancelling any pending check. An empty value reports `undefined` at once. */
  update(value: string, options?: CheckOptions): void;
  /** Checks `value` now, cancelling any pending check (for blur or submit). */
  flush(value: string, options?: CheckOptions): void;
  /** Cancels a pending check. */
  cancel(): void;
}

export const DEFAULT_DELAY = 300;

/**
 * Creates a debounced checker. `onResult` gets the `check` result, or
 * `undefined` for an empty value, together with the value that was checked.
 * Touches no DOM and no framework, so it is safe to create anywhere.
 */
export function createEmailChecker(
  onResult: (result: CheckResult | undefined, value: string) => void,
  delay: number = DEFAULT_DELAY,
): EmailChecker {
  const wait = typeof delay === "number" && Number.isFinite(delay) && delay >= 0 ? delay : DEFAULT_DELAY;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const cancel = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
  const run = (value: unknown, options?: CheckOptions) => {
    timer = undefined;
    const v = typeof value === "string" ? value : "";
    onResult(v.trim() ? check(v, options) : undefined, v);
  };

  return {
    update(value, options) {
      cancel();
      if (typeof value !== "string" || !value.trim()) return run(value, options);
      timer = setTimeout(() => run(value, options), wait);
    },
    flush(value, options) {
      cancel();
      run(value, options);
    },
    cancel,
  };
}
