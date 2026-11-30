import { createEmailChecker } from "./debounce";
import type { CheckOptions, CheckResult } from "./index";

export { createEmailChecker, type EmailChecker } from "./debounce";

export interface EmailHintOptions extends CheckOptions {
  /**
   * Where to show "Did you mean …?". By default a `<div class="mailsure-hint">`
   * is added right after the input. Pass `null` to show nothing and only use
   * `onSuggestion`.
   */
  hintElement?: HTMLElement | null;
  /** Called whenever the suggestion changes, with undefined when it goes away. */
  onSuggestion?: (suggestion: string | undefined, result: CheckResult | undefined) => void;
  /** Milliseconds to wait after the last keystroke. Default 300. Leaving the field checks at once. */
  delay?: number;
  /** Text before the suggested address. Default "Did you mean ". */
  prefix?: string;
  /** Text after the suggested address. Default "?". */
  suffix?: string;
}

/**
 * Shows "Did you mean ana@gmail.com?" under an email input. Clicking the
 * suggestion fills it in. Returns a function that removes the hint and its
 * listeners. Touches the DOM only when called, so it is safe to import on a server.
 */
export function attachEmailHint(input: HTMLInputElement, options: EmailHintOptions = {}): () => void {
  if (!input || typeof input.addEventListener !== "function") return () => {};
  const {
    hintElement,
    onSuggestion,
    delay,
    prefix = "Did you mean ",
    suffix = "?",
    ...checkOptions
  } = options ?? {};
  const doc = input.ownerDocument;

  let hint: HTMLElement | null = null;
  let created = false;
  if (hintElement === undefined) {
    hint = doc.createElement("div");
    hint.className = "mailsure-hint";
    hint.setAttribute("aria-live", "polite");
    hint.hidden = true;
    input.insertAdjacentElement("afterend", hint);
    created = true;
  } else if (hintElement) {
    hint = hintElement;
  }

  let current: string | undefined;

  const apply = () => {
    const fix = current;
    if (!fix) return;
    show(undefined, undefined);
    input.value = fix;
    // Let frameworks and listeners see the new value.
    const EventCtor = doc.defaultView?.Event ?? Event;
    input.dispatchEvent(new EventCtor("input", { bubbles: true }));
    input.focus();
  };

  function show(suggestion: string | undefined, result: CheckResult | undefined) {
    if (suggestion === current) return;
    current = suggestion;
    if (hint) {
      hint.textContent = "";
      if (suggestion) {
        const button = doc.createElement("button");
        button.type = "button";
        button.className = "mailsure-hint-fix";
        // textContent, never HTML: the address is whatever the user typed.
        button.textContent = suggestion;
        button.addEventListener("click", apply);
        hint.append(prefix, button, suffix);
        hint.hidden = false;
      } else {
        hint.hidden = true;
      }
    }
    onSuggestion?.(suggestion, result);
  }

  const checker = createEmailChecker((result) => show(result?.suggestion, result), delay);
  const onInput = () => checker.update(input.value, checkOptions);
  const onBlur = () => checker.flush(input.value, checkOptions);
  input.addEventListener("input", onInput);
  input.addEventListener("blur", onBlur);
  if (input.value) checker.flush(input.value, checkOptions);

  return () => {
    checker.cancel();
    input.removeEventListener("input", onInput);
    input.removeEventListener("blur", onBlur);
    if (hint && created) hint.remove();
    else if (hint) {
      hint.textContent = "";
      hint.hidden = true;
    }
    hint = null;
    current = undefined;
  };
}
