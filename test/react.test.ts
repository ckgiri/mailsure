import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// A tiny stand-in for React's hook runtime: enough to run useEmailCheck's state,
// refs, effects and callbacks in Node without a DOM. test/react-ssr.test.ts renders
// the same hook with the real React.
const runtime = vi.hoisted(() => {
  type Deps = readonly unknown[] | undefined;
  type EffectSlot = { kind: "effect"; deps: Deps; cleanup?: () => void };
  let slots: unknown[] = [];
  let index = 0;
  let queue: Array<{ slot: EffectSlot; fn: () => void | (() => void) }> = [];
  let busy = false;
  let dirty = false;
  let render: () => void = () => {};
  const same = (a: Deps, b: Deps) => !!a && !!b && a.length === b.length && a.every((x, i) => Object.is(x, b[i]));

  const react = {
    useRef<T>(initial: T) {
      const i = index++;
      if (!(i in slots)) slots[i] = { current: initial };
      return slots[i] as { current: T };
    },
    useState<T>(initial: T) {
      const i = index++;
      if (!(i in slots)) {
        const s = {
          value: initial,
          set: (v: T | ((prev: T) => T)) => {
            const next = typeof v === "function" ? (v as (prev: T) => T)(s.value) : v;
            if (Object.is(next, s.value)) return;
            s.value = next;
            requestRender();
          },
        };
        slots[i] = s;
      }
      const s = slots[i] as { value: T; set: (v: T) => void };
      return [s.value, s.set] as const;
    },
    useEffect(fn: () => void | (() => void), deps?: readonly unknown[]) {
      const i = index++;
      const prev = slots[i] as EffectSlot | undefined;
      if (prev && same(prev.deps, deps)) return;
      const slot: EffectSlot = { kind: "effect", deps, cleanup: prev?.cleanup };
      slots[i] = slot;
      queue.push({ slot, fn });
    },
    useCallback<T>(fn: T, deps: readonly unknown[]) {
      const i = index++;
      const prev = slots[i] as { fn: T; deps: Deps } | undefined;
      if (prev && same(prev.deps, deps)) return prev.fn;
      slots[i] = { fn, deps };
      return fn;
    },
  };

  function requestRender() {
    if (busy) dirty = true;
    else render();
  }

  function renderHook<P, R>(hook: (props: P) => R, initialProps: P) {
    slots = [];
    let props = initialProps;
    let current!: R;
    let renders = 0;
    let mounted = true;
    render = () => {
      if (!mounted) return;
      busy = true;
      do {
        dirty = false;
        index = 0;
        queue = [];
        renders++;
        current = hook(props);
        const effects = queue;
        queue = [];
        for (const { slot, fn } of effects) {
          slot.cleanup?.();
          const cleanup = fn();
          slot.cleanup = typeof cleanup === "function" ? cleanup : undefined;
        }
      } while (dirty);
      busy = false;
    };
    render();
    return {
      get current() {
        return current;
      },
      get renders() {
        return renders;
      },
      rerender(next: P) {
        props = next;
        render();
      },
      unmount() {
        for (const s of slots) {
          if (s && (s as EffectSlot).kind === "effect") (s as EffectSlot).cleanup?.();
        }
        mounted = false;
      },
    };
  }

  return { react, renderHook };
});

vi.mock("react", () => runtime.react);

import { useEmailCheck, type UseEmailCheckOptions } from "../src/react";

const { renderHook } = runtime;

interface Props {
  value: string;
  options?: UseEmailCheckOptions;
}

function mount(value: string, options?: UseEmailCheckOptions) {
  return renderHook<Props, ReturnType<typeof useEmailCheck>>((p) => useEmailCheck(p.value, p.options), { value, options });
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useEmailCheck", () => {
  it("starts empty", () => {
    const h = mount("");
    expect(h.current.result).toBeUndefined();
    expect(h.current.suggestion).toBeUndefined();
    expect(h.current.accept()).toBeUndefined();
  });

  it("checks 300 ms after the value stops changing", () => {
    const h = mount("ana@gmial.com");
    expect(h.current.result).toBeUndefined();
    vi.advanceTimersByTime(299);
    expect(h.current.result).toBeUndefined();
    vi.advanceTimersByTime(1);
    expect(h.current.result?.valid).toBe(true);
    expect(h.current.suggestion).toBe("ana@gmail.com");
  });

  it("restarts the wait on every keystroke", () => {
    const h = mount("ana@g", undefined);
    for (const v of ["ana@gm", "ana@gmi", "ana@gmia", "ana@gmial.com"]) {
      vi.advanceTimersByTime(200);
      h.rerender({ value: v });
    }
    vi.advanceTimersByTime(299);
    expect(h.current.result).toBeUndefined();
    vi.advanceTimersByTime(1);
    expect(h.current.result?.email).toBe("ana@gmial.com");
  });

  it("hides a result that belongs to an older value", () => {
    const h = mount("ana@gmial.com");
    vi.advanceTimersByTime(300);
    expect(h.current.suggestion).toBe("ana@gmail.com");
    h.rerender({ value: "ana@gmial.co" });
    expect(h.current.result).toBeUndefined();
    expect(h.current.suggestion).toBeUndefined();
  });

  it("clears at once when the value is emptied", () => {
    const h = mount("ana@gmial.com");
    vi.advanceTimersByTime(300);
    h.rerender({ value: "" });
    expect(h.current.result).toBeUndefined();
    vi.runAllTimers();
    expect(h.current.result).toBeUndefined();
  });

  it("accept() returns the suggestion and hides it", () => {
    const h = mount("ana@gmial.com");
    vi.advanceTimersByTime(300);
    expect(h.current.accept()).toBe("ana@gmail.com");
    expect(h.current.suggestion).toBeUndefined();
    // The app sets the value it got back; the new value has nothing to suggest.
    h.rerender({ value: "ana@gmail.com" });
    vi.advanceTimersByTime(300);
    expect(h.current.result?.valid).toBe(true);
    expect(h.current.suggestion).toBeUndefined();
  });

  it("passes options to check", () => {
    const h = mount("temp@mailinator.com", { allowDisposable: false });
    vi.advanceTimersByTime(300);
    expect(h.current.result?.valid).toBe(false);
    expect(h.current.result?.reason).toBe("disposable");

    const own = mount("ana@acmecrop.com", { domains: ["acmecorp.com"] });
    vi.advanceTimersByTime(300);
    expect(own.current.suggestion).toBe("ana@acmecorp.com");
  });

  it("uses a custom delay", () => {
    const h = mount("ana@gmial.com", { delay: 50 });
    vi.advanceTimersByTime(50);
    expect(h.current.suggestion).toBe("ana@gmail.com");
  });

  it("does not loop when options are a new object on every render", () => {
    const h = mount("ana@gmial.com", { allowRole: true });
    for (let i = 0; i < 5; i++) h.rerender({ value: "ana@gmial.com", options: { allowRole: true } });
    vi.advanceTimersByTime(300);
    const renders = h.renders;
    vi.advanceTimersByTime(5000);
    expect(h.renders).toBe(renders);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cancels the pending check on unmount", () => {
    const h = mount("ana@gmial.com");
    h.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
