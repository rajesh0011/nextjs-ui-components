import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { JsonInspectorApp } from "../JsonInspectorApp";

describe("JsonInspectorApp component", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("formats, minifies, displays stats, and catches invalid JSON in Formatter & Tree tab", async () => {
    const user = userEvent.setup();
    render(<JsonInspectorApp />);

    expect(screen.getByTestId("json-stats-bar")).toHaveTextContent(/keys:/i);

    await user.click(screen.getByRole("button", { name: /minify/i }));
    const editor = screen.getByLabelText(/raw json input/i) as HTMLTextAreaElement;
    expect(editor.value.includes("\n")).toBe(false);

    await user.click(screen.getByRole("button", { name: /^format$/i }));
    expect(editor.value.includes("\n")).toBe(true);

    await user.clear(editor);
    await user.type(editor, "{{broken");
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("computes structural diffs in the JSON Diff tab", async () => {
    const user = userEvent.setup();
    render(<JsonInspectorApp />);

    await user.click(screen.getByRole("tab", { name: /json diff/i }));

    const summary = screen.getByTestId("json-diff-summary");
    expect(summary).toHaveTextContent(/\+1 added/i);
    expect(summary).toHaveTextContent(/-1 removed/i);
    expect(summary).toHaveTextContent(/~3 changed/i);
  });

  it("executes an API request and renders HTTP status & generated cURL in API Tester tab", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 200,
        text: async () => JSON.stringify({ ok: true, currency: "USD" }),
      })
    );

    const user = userEvent.setup();
    render(<JsonInspectorApp />);

    await user.click(screen.getByRole("tab", { name: /api tester/i }));
    expect(screen.getByTestId("curl-snippet")).toHaveTextContent(
      "curl -X GET"
    );

    await user.click(screen.getByRole("button", { name: /send request/i }));

    await waitFor(() => {
      expect(screen.getByTestId("api-response-panel")).toHaveTextContent(
        "HTTP 200"
      );
    });
    expect(screen.getByTestId("api-response-panel")).toHaveTextContent("USD");
  });
});
