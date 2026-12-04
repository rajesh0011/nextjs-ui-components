import {
  KANBAN_COLUMN_ORDER,
  type KanbanAction,
  type KanbanBoardState,
  type KanbanCard,
  type KanbanColumnConfig,
  type KanbanColumnId,
  type KanbanFilters,
  type KanbanHistoryState,
} from "./types";

export const KANBAN_STORAGE_KEY = "ui-modules-lab:kanban:v1";
const MAX_HISTORY = 30;

export const DEFAULT_KANBAN_COLUMNS: KanbanColumnConfig[] = [
  { id: "backlog", title: "Backlog", accentDot: "bg-slate-400", wipLimit: null },
  {
    id: "in-progress",
    title: "In Progress",
    accentDot: "bg-indigo-500",
    wipLimit: 3,
  },
  { id: "review", title: "In Review", accentDot: "bg-amber-500", wipLimit: 2 },
  { id: "done", title: "Done", accentDot: "bg-emerald-500", wipLimit: null },
];

export function createInitialBoardState(): KanbanBoardState {
  const base = 1_733_300_000_000;
  return {
    columns: DEFAULT_KANBAN_COLUMNS.map((c) => ({ ...c })),
    nextKeyNumber: 108,
    cards: [
      {
        id: "card-1",
        key: "UI-101",
        title: "Design accessible drag-and-drop focus states",
        description:
          "Ensure pointer dragging and keyboard column transitions both announce status cleanly to screen readers.",
        columnId: "in-progress",
        priority: "high",
        assignee: "Aarav S.",
        points: 5,
        tags: ["Accessibility", "UI"],
        createdAt: base,
      },
      {
        id: "card-2",
        key: "UI-102",
        title: "Implement Undo/Redo command history stack",
        description:
          "Support Ctrl+Z and Ctrl+Y with bounded snapshot history for every card move, edit, and deletion.",
        columnId: "in-progress",
        priority: "urgent",
        assignee: "Priya P.",
        points: 8,
        tags: ["Architecture", "State"],
        createdAt: base + 1000,
      },
      {
        id: "card-3",
        key: "UI-103",
        title: "Add virtualized scroll window for 5,000+ rows",
        description:
          "Benchmark DOM node count and smooth scrolling frame times inside the Enterprise Data Grid.",
        columnId: "review",
        priority: "high",
        assignee: "Liam C.",
        points: 5,
        tags: ["Performance"],
        createdAt: base + 2000,
      },
      {
        id: "card-4",
        key: "UI-104",
        title: "Configure JSON-LD structured data for module pages",
        description:
          "Validate SoftwareApplication and BreadcrumbList schemas for every registered module route.",
        columnId: "done",
        priority: "medium",
        assignee: "Sofia R.",
        points: 3,
        tags: ["SEO"],
        createdAt: base + 3000,
      },
      {
        id: "card-5",
        key: "UI-105",
        title: "Build fuzzy match scorer for Ctrl+K Command Palette",
        description:
          "Rank prefix and word-boundary matches higher and return highlighted character ranges.",
        columnId: "backlog",
        priority: "medium",
        assignee: "Noah K.",
        points: 5,
        tags: ["Search", "UX"],
        createdAt: base + 4000,
      },
      {
        id: "card-6",
        key: "UI-106",
        title: "Write Vitest component & reducer suites for Kanban",
        description:
          "Verify drag transitions, WIP limit alerts, filtering, and undo/redo rollbacks.",
        columnId: "backlog",
        priority: "low",
        assignee: "Meera N.",
        points: 3,
        tags: ["Testing"],
        createdAt: base + 5000,
      },
      {
        id: "card-7",
        key: "UI-107",
        title: "Audit dark-mode contrast ratios across cards",
        description:
          "Verify WCAG AA contrast on priority badges, borders, and muted typography.",
        columnId: "done",
        priority: "low",
        assignee: "Elena M.",
        points: 2,
        tags: ["UI", "Accessibility"],
        createdAt: base + 6000,
      },
    ],
  };
}

export function createInitialKanbanHistory(): KanbanHistoryState {
  return {
    past: [],
    present: createInitialBoardState(),
    future: [],
  };
}

function pushHistory(
  history: KanbanHistoryState,
  nextPresent: KanbanBoardState
): KanbanHistoryState {
  if (nextPresent === history.present) return history;
  const nextPast = [...history.past, history.present].slice(-MAX_HISTORY);
  return {
    past: nextPast,
    present: nextPresent,
    future: [],
  };
}

function createCardId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `card-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function kanbanHistoryReducer(
  history: KanbanHistoryState,
  action: KanbanAction
): KanbanHistoryState {
  const { present } = history;

  switch (action.type) {
    case "HYDRATE": {
      return {
        past: [],
        present: action.payload,
        future: [],
      };
    }

    case "UNDO": {
      if (history.past.length === 0) return history;
      const previous = history.past[history.past.length - 1];
      return {
        past: history.past.slice(0, -1),
        present: previous,
        future: [present, ...history.future].slice(0, MAX_HISTORY),
      };
    }

    case "REDO": {
      if (history.future.length === 0) return history;
      const next = history.future[0];
      return {
        past: [...history.past, present].slice(-MAX_HISTORY),
        present: next,
        future: history.future.slice(1),
      };
    }

    case "RESET_BOARD": {
      return pushHistory(history, createInitialBoardState());
    }

    case "ADD_CARD": {
      const title = action.payload.title.trim();
      if (!title) return history;

      const newCard: KanbanCard = {
        id: action.id ?? createCardId(),
        key: `UI-${present.nextKeyNumber}`,
        title,
        description: action.payload.description.trim(),
        columnId: action.payload.columnId,
        priority: action.payload.priority,
        assignee: action.payload.assignee.trim() || "Unassigned",
        points: Math.max(1, Math.min(21, Math.round(action.payload.points || 1))),
        tags: action.payload.tags
          .map((t) => t.trim())
          .filter((t) => t.length > 0),
        createdAt: action.now ?? Date.now(),
      };

      return pushHistory(history, {
        ...present,
        nextKeyNumber: present.nextKeyNumber + 1,
        cards: [newCard, ...present.cards],
      });
    }

    case "UPDATE_CARD": {
      const exists = present.cards.some((c) => c.id === action.payload.id);
      if (!exists) return history;

      const nextCards = present.cards.map((card) => {
        if (card.id !== action.payload.id) return card;
        const changes = action.payload.changes;
        const nextTitle =
          changes.title !== undefined ? changes.title.trim() : card.title;
        if (!nextTitle) return card;

        return {
          ...card,
          title: nextTitle,
          description:
            changes.description !== undefined
              ? changes.description.trim()
              : card.description,
          columnId: changes.columnId ?? card.columnId,
          priority: changes.priority ?? card.priority,
          assignee:
            changes.assignee !== undefined
              ? changes.assignee.trim() || "Unassigned"
              : card.assignee,
          points:
            changes.points !== undefined
              ? Math.max(1, Math.min(21, Math.round(changes.points || 1)))
              : card.points,
          tags:
            changes.tags !== undefined
              ? changes.tags.map((t) => t.trim()).filter(Boolean)
              : card.tags,
        };
      });

      return pushHistory(history, { ...present, cards: nextCards });
    }

    case "DELETE_CARD": {
      const exists = present.cards.some((c) => c.id === action.payload.id);
      if (!exists) return history;

      return pushHistory(history, {
        ...present,
        cards: present.cards.filter((c) => c.id !== action.payload.id),
      });
    }

    case "MOVE_CARD": {
      const target = present.cards.find((c) => c.id === action.payload.cardId);
      if (!target) return history;

      const withoutTarget = present.cards.filter(
        (c) => c.id !== action.payload.cardId
      );
      const movedCard: KanbanCard = {
        ...target,
        columnId: action.payload.toColumnId,
      };

      const targetColCards = withoutTarget.filter(
        (c) => c.columnId === action.payload.toColumnId
      );
      const otherCards = withoutTarget.filter(
        (c) => c.columnId !== action.payload.toColumnId
      );

      const insertIdx =
        action.payload.toIndex !== undefined
          ? Math.max(0, Math.min(targetColCards.length, action.payload.toIndex))
          : 0;

      const updatedTargetCol = [
        ...targetColCards.slice(0, insertIdx),
        movedCard,
        ...targetColCards.slice(insertIdx),
      ];

      return pushHistory(history, {
        ...present,
        cards: [...updatedTargetCol, ...otherCards],
      });
    }

    case "UPDATE_WIP_LIMIT": {
      const nextLimit =
        action.payload.wipLimit === null
          ? null
          : Math.max(1, Math.min(50, Math.round(action.payload.wipLimit)));

      return pushHistory(history, {
        ...present,
        columns: present.columns.map((col) =>
          col.id === action.payload.columnId
            ? { ...col, wipLimit: nextLimit }
            : col
        ),
      });
    }

    default:
      return history;
  }
}

export function filterKanbanCards(
  cards: readonly KanbanCard[],
  filters: KanbanFilters
): KanbanCard[] {
  const query = filters.search.trim().toLowerCase();

  return cards.filter((card) => {
    if (filters.priority !== "all" && card.priority !== filters.priority) {
      return false;
    }
    if (filters.tag !== "all" && !card.tags.includes(filters.tag)) {
      return false;
    }
    if (query) {
      const text =
        `${card.key} ${card.title} ${card.description} ${card.assignee} ${card.tags.join(" ")}`.toLowerCase();
      if (!text.includes(query)) return false;
    }
    return true;
  });
}

export function getAdjacentColumnId(
  columnId: KanbanColumnId,
  direction: "prev" | "next"
): KanbanColumnId | null {
  const idx = KANBAN_COLUMN_ORDER.indexOf(columnId);
  if (idx === -1) return null;
  const nextIdx = direction === "next" ? idx + 1 : idx - 1;
  return KANBAN_COLUMN_ORDER[nextIdx] ?? null;
}

export function parseStoredKanbanState(
  raw: string | null
): KanbanBoardState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<KanbanBoardState>;
    if (
      !parsed ||
      !Array.isArray(parsed.columns) ||
      !Array.isArray(parsed.cards) ||
      typeof parsed.nextKeyNumber !== "number"
    ) {
      return null;
    }
    if (parsed.columns.length !== DEFAULT_KANBAN_COLUMNS.length) return null;
    return parsed as KanbanBoardState;
  } catch {
    return null;
  }
}
