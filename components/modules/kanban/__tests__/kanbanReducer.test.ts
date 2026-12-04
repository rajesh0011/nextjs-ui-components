import { describe, expect, it } from "vitest";
import {
  createInitialKanbanHistory,
  filterKanbanCards,
  getAdjacentColumnId,
  kanbanHistoryReducer,
  parseStoredKanbanState,
} from "../kanbanReducer";

describe("kanbanHistoryReducer and helpers", () => {
  it("adds, updates, moves, and deletes cards while recording undo/redo history", () => {
    let history = createInitialKanbanHistory();
    const initialCount = history.present.cards.length;

    history = kanbanHistoryReducer(history, {
      type: "ADD_CARD",
      id: "custom-1",
      now: 12345,
      payload: {
        title: "Build Undo Stack",
        description: "Test description",
        columnId: "backlog",
        priority: "urgent",
        assignee: "Alex K.",
        points: 8,
        tags: ["Architecture", "State"],
      },
    });

    expect(history.present.cards).toHaveLength(initialCount + 1);
    expect(history.past).toHaveLength(1);
    expect(history.present.cards[0].key).toBe("UI-108");

    // Move card to in-progress
    history = kanbanHistoryReducer(history, {
      type: "MOVE_CARD",
      payload: { cardId: "custom-1", toColumnId: "in-progress", toIndex: 0 },
    });
    expect(
      history.present.cards.find((c) => c.id === "custom-1")?.columnId
    ).toBe("in-progress");
    expect(history.past).toHaveLength(2);

    // Undo move -> back to backlog
    history = kanbanHistoryReducer(history, { type: "UNDO" });
    expect(
      history.present.cards.find((c) => c.id === "custom-1")?.columnId
    ).toBe("backlog");
    expect(history.future).toHaveLength(1);

    // Redo move -> back to in-progress
    history = kanbanHistoryReducer(history, { type: "REDO" });
    expect(
      history.present.cards.find((c) => c.id === "custom-1")?.columnId
    ).toBe("in-progress");

    // Update card
    history = kanbanHistoryReducer(history, {
      type: "UPDATE_CARD",
      payload: { id: "custom-1", changes: { title: "Updated Undo Stack" } },
    });
    expect(
      history.present.cards.find((c) => c.id === "custom-1")?.title
    ).toBe("Updated Undo Stack");

    // Delete card
    history = kanbanHistoryReducer(history, {
      type: "DELETE_CARD",
      payload: { id: "custom-1" },
    });
    expect(history.present.cards).toHaveLength(initialCount);
  });

  it("updates WIP limits and computes adjacent column transitions", () => {
    const start = createInitialKanbanHistory();
    const updated = kanbanHistoryReducer(start, {
      type: "UPDATE_WIP_LIMIT",
      payload: { columnId: "in-progress", wipLimit: 1 },
    });

    expect(
      updated.present.columns.find((c) => c.id === "in-progress")?.wipLimit
    ).toBe(1);

    expect(getAdjacentColumnId("backlog", "prev")).toBeNull();
    expect(getAdjacentColumnId("backlog", "next")).toBe("in-progress");
    expect(getAdjacentColumnId("done", "next")).toBeNull();
    expect(getAdjacentColumnId("done", "prev")).toBe("review");
  });

  it("filters cards by search, priority, and tag, and handles invalid storage JSON", () => {
    const { present } = createInitialKanbanHistory();

    const urgent = filterKanbanCards(present.cards, {
      search: "",
      priority: "urgent",
      tag: "all",
    });
    expect(urgent.every((c) => c.priority === "urgent")).toBe(true);
    expect(urgent.length).toBeGreaterThan(0);

    const seoTagged = filterKanbanCards(present.cards, {
      search: "",
      priority: "all",
      tag: "SEO",
    });
    expect(seoTagged).toHaveLength(1);

    expect(parseStoredKanbanState("{broken")).toBeNull();
    expect(parseStoredKanbanState(JSON.stringify(present))?.cards).toHaveLength(
      present.cards.length
    );
  });
});
