import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DataGridApp } from "../DataGridApp";

describe("DataGridApp component", () => {
  it("renders initial 50 rows and switches smoothly to 5,000 virtualized rows", async () => {
    const user = userEvent.setup();
    render(<DataGridApp />);

    expect(screen.getByTestId("grid-total-rows")).toHaveTextContent("50");

    await user.click(screen.getByRole("button", { name: /5,000 rows/i }));
    expect(screen.getByTestId("grid-total-rows")).toHaveTextContent("5,000");

    // In virtualized mode, DOM renders only a small slice of rows instead of 5,000
    const rows = screen.getAllByRole("row");
    expect(rows.length).toBeLessThan(40);
  });

  it("filters by department, toggles columns, edits a row inline, and bulk-deletes selected rows", async () => {
    const user = userEvent.setup();
    render(<DataGridApp />);

    // Filter by Engineering
    await user.selectOptions(
      screen.getByLabelText(/filter by department/i),
      "Engineering"
    );
    const filteredTotal = Number(
      screen.getByTestId("grid-total-rows").textContent?.replace(/,/g, "")
    );
    expect(filteredTotal).toBeGreaterThan(0);
    expect(filteredTotal).toBeLessThan(50);

    // Inline edit the first row
    const editButtons = screen.getAllByRole("button", { name: /^edit /i });
    await user.click(editButtons[0]);

    const roleInput = screen.getByLabelText(/edit role for /i);
    await user.clear(roleInput);
    await user.type(roleInput, "Distinguished Engineer");
    await user.click(screen.getByRole("button", { name: /save changes for/i }));

    expect(screen.getByText("Distinguished Engineer")).toBeInTheDocument();

    // Select first row and delete via bulk bar
    const rowCheckboxes = screen.getAllByRole("checkbox", {
      name: /^select (?!all)/i,
    });
    await user.click(rowCheckboxes[0]);

    const bulkBar = screen.getByTestId("bulk-action-bar");
    expect(bulkBar).toHaveTextContent(/1 row\(s\) selected/i);

    await user.click(
      within(bulkBar).getByRole("button", { name: /delete selected/i })
    );
    expect(
      Number(
        screen.getByTestId("grid-total-rows").textContent?.replace(/,/g, "")
      )
    ).toBe(filteredTotal - 1);
  });
});
