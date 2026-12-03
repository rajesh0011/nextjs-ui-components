import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TodoApp } from "../TodoApp";
import { TODO_STORAGE_KEY } from "../todoReducer";

describe("TodoApp component", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("renders empty state initially and lets the user add a new task", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);

    expect(screen.getByText(/your task list is empty/i)).toBeInTheDocument();

    const titleInput = screen.getByLabelText(/task title/i);
    await user.type(titleInput, "Build SEO friendly modules");
    await user.click(screen.getByRole("button", { name: /^high$/i }));
    await user.selectOptions(screen.getByLabelText(/category/i), "Learning");
    await user.click(screen.getByRole("button", { name: /add task/i }));

    expect(screen.getByText("Build SEO friendly modules")).toBeInTheDocument();
    expect(screen.getByTestId("stat-total")).toHaveTextContent("1");
    expect(screen.getByTestId("stat-active")).toHaveTextContent("1");
    expect(screen.getByTestId("stat-high-priority")).toHaveTextContent("1");
    expect(titleInput).toHaveValue("");
  });

  it("shows a validation error when submitting an empty task", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);

    await user.click(screen.getByRole("button", { name: /add task/i }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      /please enter a task title/i
    );
    expect(screen.getByTestId("stat-total")).toHaveTextContent("0");
  });

  it("edits an existing task and supports cancelling edit mode", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);

    const titleInput = screen.getByLabelText(/task title/i);
    await user.type(titleInput, "Draft UI layout");
    await user.click(screen.getByRole("button", { name: /add task/i }));

    // Enter edit mode and cancel
    await user.click(
      screen.getByRole("button", { name: /edit "draft ui layout"/i })
    );
    expect(screen.getByRole("heading", { name: /edit task/i })).toBeInTheDocument();
    expect(titleInput).toHaveValue("Draft UI layout");

    await user.click(screen.getByRole("button", { name: /cancel/i }));
    expect(screen.getByRole("heading", { name: /add new task/i })).toBeInTheDocument();
    expect(titleInput).toHaveValue("");

    // Re-enter edit mode and save changes
    await user.click(
      screen.getByRole("button", { name: /edit "draft ui layout"/i })
    );
    await user.clear(titleInput);
    await user.type(titleInput, "Finalize responsive UI layout");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    expect(
      screen.getByText("Finalize responsive UI layout")
    ).toBeInTheDocument();
    expect(screen.queryByText("Draft UI layout")).not.toBeInTheDocument();
  });

  it("toggles completion, updates progress bar, and deletes tasks cleanly", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);

    const titleInput = screen.getByLabelText(/task title/i);
    await user.type(titleInput, "Write component tests");
    await user.click(screen.getByRole("button", { name: /add task/i }));

    const checkbox = screen.getByRole("checkbox", {
      name: /mark "write component tests" as completed/i,
    });
    await user.click(checkbox);

    expect(checkbox).toHaveAttribute("aria-checked", "true");
    expect(screen.getByTestId("stat-completed")).toHaveTextContent("1");
    expect(
      screen.getByRole("progressbar", { name: /task completion progress/i })
    ).toHaveAttribute("aria-valuenow", "100");

    // Start editing then delete the same task -> should safely exit edit mode
    await user.click(
      screen.getByRole("button", { name: /edit "write component tests"/i })
    );
    await user.click(
      screen.getByRole("button", { name: /delete "write component tests"/i })
    );

    expect(screen.queryByText("Write component tests")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /add new task/i })).toBeInTheDocument();
    expect(screen.getByTestId("stat-total")).toHaveTextContent("0");
  });

  it("filters by status, priority, and search query, and clears completed tasks", async () => {
    const user = userEvent.setup();
    render(<TodoApp />);

    // Load the 3 built-in sample tasks (1 completed high, 1 active high, 1 active medium)
    await user.click(screen.getByRole("button", { name: /load sample tasks/i }));

    expect(screen.getByTestId("stat-total")).toHaveTextContent("3");

    const taskList = screen.getByRole("list", { name: /tasks/i });
    expect(within(taskList).getAllByRole("listitem")).toHaveLength(3);

    // Filter by Active status
    await user.click(screen.getByRole("button", { name: /^active/i }));
    expect(within(taskList).getAllByRole("listitem")).toHaveLength(2);

    // Filter by High priority
    await user.selectOptions(
      screen.getByLabelText(/filter by priority/i),
      "high"
    );
    expect(within(taskList).getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByText(/review seo metadata/i)).toBeInTheDocument();

    // Search with no matches -> empty filter state + reset filters
    await user.type(screen.getByLabelText(/search tasks/i), "zzzzz");
    expect(screen.getByText(/no tasks match your filters/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /reset filters/i }));
    expect(
      within(screen.getByRole("list", { name: /tasks/i })).getAllByRole("listitem")
    ).toHaveLength(3);

    // Clear completed
    await user.click(screen.getByRole("button", { name: /clear completed/i }));
    expect(screen.getByTestId("stat-total")).toHaveTextContent("2");
    expect(screen.getByTestId("stat-completed")).toHaveTextContent("0");
  });

  it("persists tasks to localStorage and hydrates them on remount", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<TodoApp />);

    await user.type(screen.getByLabelText(/task title/i), "Persist across reload");
    await user.click(screen.getByRole("button", { name: /add task/i }));

    const stored = window.localStorage.getItem(TODO_STORAGE_KEY);
    expect(stored).toContain("Persist across reload");

    unmount();

    render(<TodoApp />);
    expect(screen.getByText("Persist across reload")).toBeInTheDocument();
  });

  it("handles corrupted localStorage gracefully without crashing", () => {
    window.localStorage.setItem(TODO_STORAGE_KEY, "{corrupted-json");
    render(<TodoApp />);
    expect(screen.getByText(/your task list is empty/i)).toBeInTheDocument();
  });
});
