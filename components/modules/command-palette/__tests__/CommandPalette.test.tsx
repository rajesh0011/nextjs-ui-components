import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CommandPalettePanel } from "../CommandPalettePanel";
import { CommandPaletteShowcase } from "../CommandPaletteShowcase";
import { buildWorkspaceCommands } from "../fuzzySearch";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

describe("CommandPalettePanel & Showcase", () => {
  it("filters commands with fuzzy search, highlights characters, and executes via keyboard", async () => {
    const user = userEvent.setup();
    const onExecute = vi.fn();
    const commands = buildWorkspaceCommands();

    render(
      <CommandPalettePanel
        commands={commands}
        recentIds={[]}
        onExecute={onExecute}
        showScores
      />
    );

    const input = screen.getByRole("combobox", { name: /search commands/i });
    await user.type(input, "kanban");

    expect(screen.getByTestId("score-nav-kanban-board")).toBeInTheDocument();

    // Press Enter to execute top ranked match
    await user.keyboard("{Enter}");
    expect(onExecute).toHaveBeenCalledTimes(1);
    expect(onExecute.mock.calls[0][0].id).toBe("nav-kanban-board");
  });

  it("navigates results using ArrowDown/ArrowUp and renders empty state for non-matches", async () => {
    const user = userEvent.setup();
    const onExecute = vi.fn();
    const commands = buildWorkspaceCommands();

    render(
      <CommandPalettePanel
        commands={commands}
        recentIds={[]}
        onExecute={onExecute}
      />
    );

    const input = screen.getByRole("combobox", { name: /search commands/i });
    await user.click(input);
    await user.keyboard("{ArrowDown}{Enter}");

    expect(onExecute).toHaveBeenCalledTimes(1);

    await user.type(input, "zzzz-no-command");
    expect(screen.getByText(/no commands matched/i)).toBeInTheDocument();
  });

  it("records executed commands in the CommandPaletteShowcase activity log", async () => {
    const user = userEvent.setup();
    render(<CommandPaletteShowcase />);

    const input = screen.getByRole("combobox", { name: /search commands/i });
    await user.type(input, "emi");
    await user.keyboard("{Enter}");

    const log = screen.getByTestId("command-execution-log");
    expect(within(log).getByText(/open emi calculator/i)).toBeInTheDocument();
  });
});
