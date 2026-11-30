import { useCallback, useEffect, useRef, useState } from "react";
import { createEmailChecker, type EmailChecker } from "./debounce";
import type { CheckOptions, CheckResult } from "./index";

export { createEmailChecker, type EmailChecker } from "./debounce";

export interface UseEmailCheckOptions extends CheckOptions {
  /** Milliseconds to wait after the last change before checking. Default 300. */
  delay?: number;
}

export interface EmailCheck {
  /** The `check` result for the current value, or undefined while typing or when empty. */
  result: CheckResult | undefined;
  /** The corrected address when the domain looks like a typo ("ana@gmail.com"). */
  suggestion: string | undefined;
  /** Returns the suggested address so you can set it as the value, and hides the suggestion. */
  accept(): string | undefined;
}

/**
 * Checks an email input as the user types, debounced. Options are passed to
 * `check`; the latest options are used, so inline objects are fine.
 *
 *     const { result, suggestion, accept } = useEmailCheck(email);
 *     // <button onClick={() => setEmail(accept()!)}>Did you mean {suggestion}?</button>
 */
export function useEmailCheck(value: string, options: UseEmailCheckOptions = {}): EmailCheck {
  const optionsRef = useRef<UseEmailCheckOptions>(options);
  const checkerRef = useRef<EmailChecker | null>(null);
  const [state, setState] = useState<{ value: string; result: CheckResult } | undefined>(undefined);
  const delay = options?.delay;

  useEffect(() => {
    optionsRef.current = options ?? {};
  });

  useEffect(() => {
    const checker = createEmailChecker((result, checked) => setState(result ? { value: checked, result } : undefined), delay);
    checkerRef.current = checker;
    return () => {
      checker.cancel();
      checkerRef.current = null;
    };
  }, [delay]);

  useEffect(() => {
    const { delay: _delay, ...checkOptions } = optionsRef.current;
    checkerRef.current?.update(value, checkOptions);
  }, [value, delay]);

  // A result for an older value is stale: hide it until the new check runs.
  const result = state && state.value === value ? state.result : undefined;
  const suggestion = result?.suggestion;
  const accept = useCallback(() => {
    if (suggestion) setState(undefined);
    return suggestion;
  }, [suggestion]);

  return { result, suggestion, accept };
}
