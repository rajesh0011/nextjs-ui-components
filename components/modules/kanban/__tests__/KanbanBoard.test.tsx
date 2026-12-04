import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { KanbanBoard } from "../KanbanBoard";

describe("KanbanBoard component", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders all 4 workflow columns and supports creating a new task card", async () => {
    const user = userEvent.setup();
    render(<KanbanBoard />);

    expect(screen.getByTestId("kanban-column-backlog")).toBeInTheDocument();
    expect(screen.getByTestId("kanban-column-in-progress")).toBeInTheDocument();
    expect(screen.getByTestId("kanban-column-review")).toBeInTheDocument();
    expect(screen.getByTestId("kanban-column-done")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /new task/i }));
    await user.type(
      screen.getByLabelText(/^title$/i),
      "Ship Kanban DnD tests"
    );
    await user.click(screen.getByRole("button", { name: /create card/i }));

    expect(screen.getByText("Ship Kanban DnD tests")).toBeInTheDocument();
    expect(screen.getByTestId("kanban-total-cards")).toHaveTextContent("8 Tasks");
  });

  it("moves cards across columns with keyboard buttons, triggers WIP alerts, and supports Undo/Redo", async () => {
    const user = userEvent.setup();
    render(<KanbanBoard />);

    const reviewCol = screen.getByTestId("kanban-column-review");
    const inProgressCol = screen.getByTestId("kanban-column-in-progress");

    // Move first In Progress card right into In Review (which has WIP limit 2, starts with 1 -> 2)
    const moveRightBtns = within(inProgressCol).getAllByRole("button", {
      name: /move .* right/i,
    });
    await user.click(moveRightBtns[0]);

    // Move second In Progress card right into In Review -> now 3/2 => WIP alert appears
    const remainingRightBtns = within(inProgressCol).getAllByRole("button", {
      name: /move .* right/i,
    });
    await user.click(remainingRightBtns[0]);

    expect(within(reviewCol).getByRole("alert")).toHaveTextContent(
      /wip limit exceeded/i
    );

    // Undo should drop count back to 2/2 and clear WIP alert
    await user.click(screen.getByRole("button", { name: /undo last action/i }));
    expect(within(reviewCol).queryByRole("alert")).not.toBeInTheDocument();

    // Redo restores the 3/2 WIP alert
    await user.click(
      screen.getByRole("button", { name: /redo last undone action/i })
    );
    expect(within(reviewCol).getByRole("alert")).toHaveTextContent(
      /wip limit exceeded/i
    );
  });
});
