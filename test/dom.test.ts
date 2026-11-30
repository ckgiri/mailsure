import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { attachEmailHint } from "../src/dom";

// A minimal DOM: just what attachEmailHint uses. Tests run in Node, with no document.
class FakeDocument {
  defaultView = undefined;
  activeElement: FakeElement | null = null;
  createElement(tag: string) {
    return new FakeElement(tag, this);
  }
}

class FakeElement extends EventTarget {
  className = "";
  hidden = false;
  type = "";
  value = "";
  attributes = new Map<string, string>();
  children: Array<FakeElement | string> = [];
  parent: FakeElement | null = null;

  constructor(
    public tagName: string,
    public ownerDocument: FakeDocument,
  ) {
    super();
  }
  get textContent(): string {
    return this.children.map((c) => (typeof c === "string" ? c : c.textContent)).join("");
  }
  set textContent(v: string) {
    for (const c of this.children) if (typeof c !== "string") c.parent = null;
    this.children = v ? [v] : [];
  }
  set innerHTML(_v: string) {
    throw new Error("innerHTML must never be used");
  }
  get elements(): FakeElement[] {
    return this.children.filter((c): c is FakeElement => typeof c !== "string");
  }
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
  append(...nodes: Array<FakeElement | string>) {
    for (const n of nodes) {
      if (typeof n !== "string") n.parent = this;
      this.children.push(n);
    }
  }
  insertAdjacentElement(position: string, el: FakeElement) {
    if (position !== "afterend" || !this.parent) throw new Error("unsupported");
    const siblings = this.parent.children;
    siblings.splice(siblings.indexOf(this) + 1, 0, el);
    el.parent = this.parent;
    return el;
  }
  remove() {
    if (!this.parent) return;
    const siblings = this.parent.children;
    siblings.splice(siblings.indexOf(this), 1);
    this.parent = null;
  }
  focus() {
    this.ownerDocument.activeElement = this;
  }
  click() {
    this.dispatchEvent(new Event("click"));
  }
}

function setup(value = "") {
  const doc = new FakeDocument();
  const form = doc.createElement("form");
  const input = doc.createElement("input");
  input.value = value;
  form.append(input);
  return { doc, form, input, el: input as unknown as HTMLInputElement };
}

function type(input: FakeElement, value: string) {
  input.value = value;
  input.dispatchEvent(new Event("input"));
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("attachEmailHint", () => {
  it("is safe to import without a DOM", () => {
    expect(typeof document).toBe("undefined");
    expect(typeof attachEmailHint).toBe("function");
  });

  it("adds a hidden hint right after the input", () => {
    const { form, input, el } = setup();
    attachEmailHint(el);
    expect(form.children).toHaveLength(2);
    const hint = form.elements[1]!;
    expect(form.elements[0]).toBe(input);
    expect(hint.className).toBe("mailsure-hint");
    expect(hint.attributes.get("aria-live")).toBe("polite");
    expect(hint.hidden).toBe(true);
  });

  it("shows the suggestion 300 ms after typing stops", () => {
    const { form, input, el } = setup();
    attachEmailHint(el);
    const hint = form.elements[1]!;
    type(input, "ana@gmial.com");
    vi.advanceTimersByTime(299);
    expect(hint.hidden).toBe(true);
    vi.advanceTimersByTime(1);
    expect(hint.hidden).toBe(false);
    expect(hint.textContent).toBe("Did you mean ana@gmail.com?");
    const button = hint.elements[0]!;
    expect(button.tagName).toBe("button");
    expect(button.type).toBe("button");
    expect(button.textContent).toBe("ana@gmail.com");
  });

  it("fills the input when the suggestion is clicked", () => {
    const { doc, form, input, el } = setup();
    const seen: string[] = [];
    input.addEventListener("input", () => seen.push(input.value));
    attachEmailHint(el);
    const hint = form.elements[1]!;
    type(input, "ana@gmial.com");
    vi.advanceTimersByTime(300);
    hint.elements[0]!.click();
    expect(input.value).toBe("ana@gmail.com");
    expect(seen).toEqual(["ana@gmial.com", "ana@gmail.com"]);
    expect(hint.hidden).toBe(true);
    expect(hint.textContent).toBe("");
    expect(doc.activeElement).toBe(input);
    vi.runAllTimers();
    expect(hint.hidden).toBe(true);
  });

  it("checks at once when the input loses focus", () => {
    const { form, input, el } = setup();
    attachEmailHint(el);
    input.value = "ana@outlok.com";
    input.dispatchEvent(new Event("blur"));
    expect(form.elements[1]!.textContent).toBe("Did you mean ana@outlook.com?");
  });

  it("checks a value that is already there", () => {
    const { form, el } = setup("ana@yahoo.co.on");
    attachEmailHint(el);
    expect(form.elements[1]!.textContent).toBe("Did you mean ana@yahoo.co.in?");
  });

  it("hides the hint for a correct address", () => {
    const { form, input, el } = setup("ana@gmial.com");
    attachEmailHint(el);
    const hint = form.elements[1]!;
    expect(hint.hidden).toBe(false);
    type(input, "ana@gmail.com");
    vi.advanceTimersByTime(300);
    expect(hint.hidden).toBe(true);
    expect(hint.textContent).toBe("");
  });

  it("renders the address as text, never as HTML", () => {
    const { form, el } = setup('"<img src=x>"@gmial.com');
    attachEmailHint(el);
    const hint = form.elements[1]!;
    expect(hint.elements[0]!.textContent).toBe('"<img src=x>"@gmail.com');
    expect(hint.elements[0]!.elements).toHaveLength(0);
  });

  it("uses your hint element and leaves it in place on cleanup", () => {
    const { doc, form, input, el } = setup();
    const mine = doc.createElement("small");
    form.append(mine);
    const stop = attachEmailHint(el, { hintElement: mine as unknown as HTMLElement, prefix: "Meinten Sie ", suffix: " ?" });
    expect(form.children).toHaveLength(2);
    type(input, "ana@gmial.com");
    vi.advanceTimersByTime(300);
    expect(mine.textContent).toBe("Meinten Sie ana@gmail.com ?");
    stop();
    expect(form.children).toHaveLength(2);
    expect(mine.textContent).toBe("");
    expect(mine.hidden).toBe(true);
  });

  it("calls onSuggestion when the suggestion changes", () => {
    const { form, input, el } = setup();
    const onSuggestion = vi.fn();
    attachEmailHint(el, { hintElement: null, onSuggestion });
    expect(form.children).toHaveLength(1);
    type(input, "ana@gmial.com");
    vi.advanceTimersByTime(300);
    type(input, "ana@gmial.com ");
    vi.advanceTimersByTime(300);
    type(input, "ana@gmail.com");
    vi.advanceTimersByTime(300);
    expect(onSuggestion).toHaveBeenCalledTimes(2);
    expect(onSuggestion.mock.calls[0]![0]).toBe("ana@gmail.com");
    expect(onSuggestion.mock.calls[0]![1].valid).toBe(true);
    expect(onSuggestion.mock.calls[1]![0]).toBeUndefined();
  });

  it("passes check options through", () => {
    const { form, input, el } = setup();
    attachEmailHint(el, { domains: ["acmecorp.com"], delay: 10 });
    type(input, "ana@acmecrop.com");
    vi.advanceTimersByTime(10);
    expect(form.elements[1]!.textContent).toBe("Did you mean ana@acmecorp.com?");
  });

  it("cleanup removes the hint, the listeners and pending checks", () => {
    const { form, input, el } = setup();
    const onSuggestion = vi.fn();
    const stop = attachEmailHint(el, { onSuggestion });
    type(input, "ana@gmial.com");
    stop();
    expect(form.children).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);
    type(input, "ana@gmial.com");
    input.dispatchEvent(new Event("blur"));
    vi.runAllTimers();
    expect(onSuggestion).not.toHaveBeenCalled();
    stop();
  });

  it("does nothing for something that isn't an element", () => {
    expect(() => attachEmailHint(null as never)()).not.toThrow();
    expect(() => attachEmailHint({} as never)()).not.toThrow();
  });
});
