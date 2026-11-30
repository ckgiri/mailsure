import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createEmailChecker } from "../src/debounce";
import type { CheckResult } from "../src/index";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function recorder() {
  const calls: Array<[CheckResult | undefined, string]> = [];
  return { calls, onResult: (r: CheckResult | undefined, v: string) => void calls.push([r, v]) };
}

describe("createEmailChecker", () => {
  it("checks once, 300 ms after the last change", () => {
    const { calls, onResult } = recorder();
    const c = createEmailChecker(onResult);
    c.update("ana@g");
    vi.advanceTimersByTime(200);
    c.update("ana@gmi");
    vi.advanceTimersByTime(200);
    c.update("ana@gmial.com");
    vi.advanceTimersByTime(299);
    expect(calls).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(calls).toHaveLength(1);
    expect(calls[0]![1]).toBe("ana@gmial.com");
    expect(calls[0]![0]?.suggestion).toBe("ana@gmail.com");
  });

  it("reports an empty value at once", () => {
    const { calls, onResult } = recorder();
    const c = createEmailChecker(onResult);
    c.update("ana@gmial.com");
    c.update("   ");
    expect(calls).toEqual([[undefined, "   "]]);
    vi.runAllTimers();
    expect(calls).toHaveLength(1);
  });

  it("flush checks now and cancels the pending check", () => {
    const { calls, onResult } = recorder();
    const c = createEmailChecker(onResult);
    c.update("ana@gmial.com");
    c.flush("ana@outlok.com");
    expect(calls).toHaveLength(1);
    expect(calls[0]![0]?.suggestion).toBe("ana@outlook.com");
    vi.runAllTimers();
    expect(calls).toHaveLength(1);
  });

  it("cancel drops the pending check", () => {
    const { calls, onResult } = recorder();
    const c = createEmailChecker(onResult);
    c.update("ana@gmial.com");
    c.cancel();
    vi.runAllTimers();
    expect(calls).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("uses a custom delay, and 300 ms for a bad one", () => {
    const fast = recorder();
    createEmailChecker(fast.onResult, 50).update("a@example.com");
    vi.advanceTimersByTime(50);
    expect(fast.calls).toHaveLength(1);

    for (const bad of [-1, Number.NaN, Infinity, "10" as never]) {
      const r = recorder();
      createEmailChecker(r.onResult, bad).update("a@example.com");
      vi.advanceTimersByTime(299);
      expect(r.calls).toHaveLength(0);
      vi.advanceTimersByTime(1);
      expect(r.calls).toHaveLength(1);
    }
  });

  it("passes options to check", () => {
    const { calls, onResult } = recorder();
    const c = createEmailChecker(onResult);
    c.flush("temp@mailinator.com", { allowDisposable: false });
    expect(calls[0]![0]?.reason).toBe("disposable");
    c.flush("ana@acmecrop.com", { domains: ["acmecorp.com"] });
    expect(calls[1]![0]?.suggestion).toBe("ana@acmecorp.com");
  });

  it("treats non-strings as empty", () => {
    const { calls, onResult } = recorder();
    const c = createEmailChecker(onResult);
    c.update(null as never);
    c.flush(42 as never);
    expect(calls).toEqual([
      [undefined, ""],
      [undefined, ""],
    ]);
  });
});
