import { describe, expect, it } from "vitest";
import {
  calculateTodoStats,
  createSampleTodos,
  filterAndSortTodos,
  initialTodoState,
  isOverdue,
  parseStoredTodos,
  todoReducer,
} from "../todoReducer";
import type { TodoItem, TodoState } from "../types";

const makeTodo = (overrides: Partial<TodoItem> = {}): TodoItem => ({
  id: "todo-1",
  title: "Ship Todo module",
  completed: false,
  priority: "medium",
  category: "Work",
  dueDate: "",
  createdAt: 1_000,
  updatedAt: 1_000,
  ...overrides,
});

describe("todoReducer", () => {
  it("adds a trimmed task to the top of the list", () => {
    const next = todoReducer(initialTodoState, {
      type: "ADD",
      id: "id-1",
      now: 2_000,
      payload: {
        title: "  Write unit tests  ",
        priority: "high",
        category: "Learning",
        dueDate: "2026-12-10",
      },
    });

    expect(next.items).toHaveLength(1);
    expect(next.items[0]).toEqual({
      id: "id-1",
      title: "Write unit tests",
      completed: false,
      priority: "high",
      category: "Learning",
      dueDate: "2026-12-10",
      createdAt: 2_000,
      updatedAt: 2_000,
    });
  });

  it("ignores blank task titles on ADD and UPDATE", () => {
    const afterBlankAdd = todoReducer(initialTodoState, {
      type: "ADD",
      payload: {
        title: "    ",
        priority: "low",
        category: "Personal",
        dueDate: "",
      },
    });
    expect(afterBlankAdd.items).toHaveLength(0);

    const existing: TodoState = { items: [makeTodo()], editingId: "todo-1" };
    const afterBlankUpdate = todoReducer(existing, {
      type: "UPDATE",
      payload: {
        id: "todo-1",
        changes: {
          title: "   ",
          priority: "high",
          category: "Work",
          dueDate: "",
        },
      },
    });
    expect(afterBlankUpdate).toBe(existing);
  });

  it("updates an existing task and clears editingId", () => {
    const state: TodoState = {
      items: [makeTodo({ id: "t1", title: "Old title" })],
      editingId: "t1",
    };

    const next = todoReducer(state, {
      type: "UPDATE",
      now: 5_000,
      payload: {
        id: "t1",
        changes: {
          title: "New title",
          priority: "high",
          category: "Health",
          dueDate: "2026-12-20",
        },
      },
    });

    expect(next.editingId).toBeNull();
    expect(next.items[0].title).toBe("New title");
    expect(next.items[0].priority).toBe("high");
    expect(next.items[0].category).toBe("Health");
    expect(next.items[0].dueDate).toBe("2026-12-20");
    expect(next.items[0].updatedAt).toBe(5_000);
  });

  it("toggles completion status of a specific task", () => {
    const state: TodoState = {
      items: [makeTodo({ id: "t1", completed: false })],
      editingId: null,
    };

    const completed = todoReducer(state, {
      type: "TOGGLE",
      payload: { id: "t1" },
      now: 3_000,
    });
    expect(completed.items[0].completed).toBe(true);

    const activeAgain = todoReducer(completed, {
      type: "TOGGLE",
      payload: { id: "t1" },
      now: 4_000,
    });
    expect(activeAgain.items[0].completed).toBe(false);
  });

  it("deletes a task and resets editingId when deleting the currently edited item", () => {
    const state: TodoState = {
      items: [makeTodo({ id: "t1" }), makeTodo({ id: "t2", title: "Second" })],
      editingId: "t1",
    };

    const next = todoReducer(state, {
      type: "DELETE",
      payload: { id: "t1" },
    });

    expect(next.items.map((i) => i.id)).toEqual(["t2"]);
    expect(next.editingId).toBeNull();
  });

  it("preserves editingId when deleting a different item", () => {
    const state: TodoState = {
      items: [makeTodo({ id: "t1" }), makeTodo({ id: "t2" })],
      editingId: "t1",
    };

    const next = todoReducer(state, {
      type: "DELETE",
      payload: { id: "t2" },
    });

    expect(next.editingId).toBe("t1");
  });

  it("supports START_EDIT and CANCEL_EDIT safely", () => {
    const state: TodoState = { items: [makeTodo({ id: "t1" })], editingId: null };

    const started = todoReducer(state, {
      type: "START_EDIT",
      payload: { id: "t1" },
    });
    expect(started.editingId).toBe("t1");

    const missing = todoReducer(state, {
      type: "START_EDIT",
      payload: { id: "unknown" },
    });
    expect(missing.editingId).toBeNull();

    const cancelled = todoReducer(started, { type: "CANCEL_EDIT" });
    expect(cancelled.editingId).toBeNull();
  });

  it("toggles all tasks complete when any are active, and active when all are completed", () => {
    const state: TodoState = {
      items: [
        makeTodo({ id: "t1", completed: true }),
        makeTodo({ id: "t2", completed: false }),
      ],
      editingId: null,
    };

    const allDone = todoReducer(state, { type: "TOGGLE_ALL", now: 8_000 });
    expect(allDone.items.every((i) => i.completed)).toBe(true);

    const allActive = todoReducer(allDone, { type: "TOGGLE_ALL", now: 9_000 });
    expect(allActive.items.every((i) => !i.completed)).toBe(true);
  });

  it("clears completed tasks and clears editingId if the edited item was completed", () => {
    const state: TodoState = {
      items: [
        makeTodo({ id: "t1", completed: true }),
        makeTodo({ id: "t2", completed: false }),
      ],
      editingId: "t1",
    };

    const next = todoReducer(state, { type: "CLEAR_COMPLETED" });
    expect(next.items.map((i) => i.id)).toEqual(["t2"]);
    expect(next.editingId).toBeNull();
  });
});

describe("Todo selectors and utilities", () => {
  const items: TodoItem[] = [
    makeTodo({
      id: "1",
      title: "Alpha task",
      priority: "low",
      category: "Personal",
      completed: false,
      dueDate: "2026-12-15",
      createdAt: 100,
    }),
    makeTodo({
      id: "2",
      title: "Beta urgent report",
      priority: "high",
      category: "Work",
      completed: false,
      dueDate: "2026-12-05",
      createdAt: 200,
    }),
    makeTodo({
      id: "3",
      title: "Gamma finished",
      priority: "medium",
      category: "Learning",
      completed: true,
      dueDate: "",
      createdAt: 300,
    }),
  ];

  it("filters by status, priority, and search query", () => {
    expect(
      filterAndSortTodos(items, {
        status: "active",
        priority: "all",
        search: "",
        sortBy: "newest",
      }).map((i) => i.id)
    ).toEqual(["2", "1"]);

    expect(
      filterAndSortTodos(items, {
        status: "completed",
        priority: "all",
        search: "",
        sortBy: "newest",
      }).map((i) => i.id)
    ).toEqual(["3"]);

    expect(
      filterAndSortTodos(items, {
        status: "all",
        priority: "high",
        search: "report",
        sortBy: "newest",
      }).map((i) => i.id)
    ).toEqual(["2"]);

    expect(
      filterAndSortTodos(items, {
        status: "all",
        priority: "all",
        search: "learning",
        sortBy: "newest",
      }).map((i) => i.id)
    ).toEqual(["3"]);
  });

  it("sorts by oldest, priority, and due date", () => {
    expect(
      filterAndSortTodos(items, {
        status: "all",
        priority: "all",
        search: "",
        sortBy: "oldest",
      }).map((i) => i.id)
    ).toEqual(["1", "2", "3"]);

    expect(
      filterAndSortTodos(items, {
        status: "all",
        priority: "all",
        search: "",
        sortBy: "priority",
      }).map((i) => i.id)
    ).toEqual(["2", "3", "1"]);

    expect(
      filterAndSortTodos(items, {
        status: "all",
        priority: "all",
        search: "",
        sortBy: "dueDate",
      }).map((i) => i.id)
    ).toEqual(["2", "1", "3"]);
  });

  it("calculates accurate todo statistics", () => {
    expect(calculateTodoStats(items)).toEqual({
      total: 3,
      active: 2,
      completed: 1,
      highPriorityActive: 1,
      completionRate: 33,
    });

    expect(calculateTodoStats([])).toEqual({
      total: 0,
      active: 0,
      completed: 0,
      highPriorityActive: 0,
      completionRate: 0,
    });
  });

  it("parses valid stored JSON and filters out malformed entries safely", () => {
    const valid = createSampleTodos(10_000);
    expect(parseStoredTodos(JSON.stringify(valid))).toEqual(valid);
    expect(parseStoredTodos("not-valid-json{")).toEqual([]);
    expect(parseStoredTodos(JSON.stringify({ wrong: true }))).toEqual([]);
    expect(
      parseStoredTodos(
        JSON.stringify([
          valid[0],
          { id: "bad", title: "", completed: false, priority: "invalid" },
        ])
      )
    ).toEqual([valid[0]]);
  });

  it("detects overdue dates only for incomplete tasks with past due dates", () => {
    expect(isOverdue("2026-12-01", false, "2026-12-03")).toBe(true);
    expect(isOverdue("2026-12-01", true, "2026-12-03")).toBe(false);
    expect(isOverdue("2026-12-03", false, "2026-12-03")).toBe(false);
    expect(isOverdue("2026-12-05", false, "2026-12-03")).toBe(false);
    expect(isOverdue("", false, "2026-12-03")).toBe(false);
  });
});
