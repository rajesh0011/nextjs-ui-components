import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ModuleCatalog } from "../ModuleCatalog";
import { getAllModules, getModuleCategories } from "@/lib/modules";

describe("ModuleCatalog component", () => {
  const modules = getAllModules();
  const categories = getModuleCategories();

  it("renders all registered modules with a live link to the Todo module", () => {
    render(<ModuleCatalog modules={modules} categories={categories} />);

    expect(
      screen.getByRole("heading", { name: /todo application/i })
    ).toBeInTheDocument();

    const todoLink = screen.getByRole("link", {
      name: /open todo application/i,
    });
    expect(todoLink).toHaveAttribute("href", "/modules/todo");
  });

  it("filters modules by search query and category", async () => {
    const user = userEvent.setup();
    render(<ModuleCatalog modules={modules} categories={categories} />);

    await user.click(screen.getByRole("button", { name: "Productivity" }));
    expect(
      screen.getByRole("heading", { name: /todo application/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /kanban workspace/i })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "All" }));
    await user.type(screen.getByLabelText(/search ui modules/i), "kanban");

    expect(
      screen.getByRole("heading", { name: /kanban workspace/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /todo application/i })
    ).not.toBeInTheDocument();
  });

  it("displays an empty state with reset action when no module matches", async () => {
    const user = userEvent.setup();
    render(<ModuleCatalog modules={modules} categories={categories} />);

    await user.type(
      screen.getByLabelText(/search ui modules/i),
      "nonexistent-xyz"
    );
    expect(screen.getByText(/no modules match/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /reset filters/i }));
    expect(
      screen.getByRole("heading", { name: /todo application/i })
    ).toBeInTheDocument();
  });
});
