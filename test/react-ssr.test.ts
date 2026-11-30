import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { useEmailCheck } from "../src/react";

function Field(props: { email: string }) {
  const { result, suggestion, accept } = useEmailCheck(props.email, { allowDisposable: false });
  return createElement(
    "p",
    null,
    `result:${result === undefined ? "none" : "set"} suggestion:${suggestion ?? "none"} accept:${accept() ?? "none"}`,
  );
}

describe("useEmailCheck with the real React", () => {
  it("renders on the server without touching the DOM", () => {
    expect(typeof document).toBe("undefined");
    const html = renderToString(createElement(Field, { email: "ana@gmial.com" }));
    // Effects don't run on the server: nothing is checked until the browser takes over.
    expect(html).toBe("<p>result:none suggestion:none accept:none</p>");
  });
});
