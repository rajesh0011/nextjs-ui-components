import {
  TODO_CATEGORIES,
  TODO_PRIORITIES,
  type TodoAction,
  type TodoCategory,
  type TodoFilterOptions,
  type TodoItem,
  type TodoPriority,
  type TodoState,
  type TodoStats,
} from "./types";

export const TODO_STORAGE_KEY = "ui-modules-lab:todos:v1";

export const initialTodoState: TodoState = {
  items: [],
  editingId: null,
};

const PRIORITY_WEIGHT: Record<TodoPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export function createTodoId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `todo-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function todoReducer(state: TodoState, action: TodoAction): TodoState {
  switch (action.type) {
    case "HYDRATE": {
      return {
        items: action.payload,
        editingId: null,
      };
    }

    case "ADD": {
      const title = action.payload.title.trim();
      if (!title) return state;

      const timestamp = action.now ?? Date.now();
      const newTodo: TodoItem = {
        id: action.id ?? createTodoId(),
        title,
        completed: false,
        priority: action.payload.priority,
        category: action.payload.category,
        dueDate: action.payload.dueDate,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      return {
        ...state,
        items: [newTodo, ...state.items],
      };
    }

    case "UPDATE": {
      const title = action.payload.changes.title.trim();
      if (!title) return state;

      const timestamp = action.now ?? Date.now();
      return {
        items: state.items.map((item) =>
          item.id === action.payload.id
            ? {
                ...item,
                title,
                priority: action.payload.changes.priority,
                category: action.payload.changes.category,
                dueDate: action.payload.changes.dueDate,
                updatedAt: timestamp,
              }
            : item
        ),
        editingId: null,
      };
    }

    case "TOGGLE": {
      const timestamp = action.now ?? Date.now();
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.payload.id
            ? { ...item, completed: !item.completed, updatedAt: timestamp }
            : item
        ),
      };
    }

    case "DELETE": {
      return {
        items: state.items.filter((item) => item.id !== action.payload.id),
        editingId:
          state.editingId === action.payload.id ? null : state.editingId,
      };
    }

    case "START_EDIT": {
      const exists = state.items.some((item) => item.id === action.payload.id);
      if (!exists) return state;
      return {
        ...state,
        editingId: action.payload.id,
      };
    }

    case "CANCEL_EDIT": {
      return {
        ...state,
        editingId: null,
      };
    }

    case "TOGGLE_ALL": {
      if (state.items.length === 0) return state;
      const shouldCompleteAll = state.items.some((item) => !item.completed);
      const timestamp = action.now ?? Date.now();
      return {
        ...state,
        items: state.items.map((item) => ({
          ...item,
          completed: shouldCompleteAll,
          updatedAt: timestamp,
        })),
      };
    }

    case "CLEAR_COMPLETED": {
      const remaining = state.items.filter((item) => !item.completed);
      const editingStillExists = remaining.some(
        (item) => item.id === state.editingId
      );
      return {
        items: remaining,
        editingId: editingStillExists ? state.editingId : null,
      };
    }

    case "LOAD_SAMPLES": {
      return {
        items: action.payload,
        editingId: null,
      };
    }

    default:
      return state;
  }
}

export function filterAndSortTodos(
  items: readonly TodoItem[],
  options: TodoFilterOptions
): TodoItem[] {
  const query = options.search.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (options.status === "active" && item.completed) return false;
    if (options.status === "completed" && !item.completed) return false;
    if (options.priority !== "all" && item.priority !== options.priority) {
      return false;
    }
    if (query) {
      const matchesTitle = item.title.toLowerCase().includes(query);
      const matchesCategory = item.category.toLowerCase().includes(query);
      if (!matchesTitle && !matchesCategory) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (options.sortBy) {
      case "oldest":
        return a.createdAt - b.createdAt;
      case "priority": {
        const diff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        return diff !== 0 ? diff : b.createdAt - a.createdAt;
      }
      case "dueDate": {
        if (!a.dueDate && !b.dueDate) return b.createdAt - a.createdAt;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        const cmp = a.dueDate.localeCompare(b.dueDate);
        return cmp !== 0 ? cmp : b.createdAt - a.createdAt;
      }
      case "newest":
      default:
        return b.createdAt - a.createdAt;
    }
  });
}

export function calculateTodoStats(items: readonly TodoItem[]): TodoStats {
  const total = items.length;
  const completed = items.filter((item) => item.completed).length;
  const active = total - completed;
  const highPriorityActive = items.filter(
    (item) => !item.completed && item.priority === "high"
  ).length;
  const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);

  return {
    total,
    active,
    completed,
    highPriorityActive,
    completionRate,
  };
}

function isValidPriority(value: unknown): value is TodoPriority {
  return (
    typeof value === "string" &&
    (TODO_PRIORITIES as readonly string[]).includes(value)
  );
}

function isValidCategory(value: unknown): value is TodoCategory {
  return (
    typeof value === "string" &&
    (TODO_CATEGORIES as readonly string[]).includes(value)
  );
}

export function parseStoredTodos(raw: string | null): TodoItem[] {
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((entry): entry is TodoItem => {
      if (!entry || typeof entry !== "object") return false;
      const candidate = entry as Record<string, unknown>;
      return (
        typeof candidate.id === "string" &&
        candidate.id.length > 0 &&
        typeof candidate.title === "string" &&
        candidate.title.trim().length > 0 &&
        typeof candidate.completed === "boolean" &&
        isValidPriority(candidate.priority) &&
        isValidCategory(candidate.category) &&
        typeof candidate.dueDate === "string" &&
        typeof candidate.createdAt === "number" &&
        typeof candidate.updatedAt === "number"
      );
    });
  } catch {
    return [];
  }
}

export function isOverdue(dueDate: string, completed: boolean, todayIso?: string): boolean {
  if (!dueDate || completed) return false;
  const today = todayIso ?? new Date().toISOString().slice(0, 10);
  return dueDate < today;
}

export function createSampleTodos(baseTime = Date.now()): TodoItem[] {
  return [
    {
      id: "sample-1",
      title: "Design reusable module architecture for future UI components",
      completed: true,
      priority: "high",
      category: "Work",
      dueDate: "",
      createdAt: baseTime - 3000,
      updatedAt: baseTime - 3000,
    },
    {
      id: "sample-2",
      title: "Review SEO metadata, sitemap, and structured JSON-LD tags",
      completed: false,
      priority: "high",
      category: "Work",
      dueDate: new Date(baseTime + 86_400_000).toISOString().slice(0, 10),
      createdAt: baseTime - 2000,
      updatedAt: baseTime - 2000,
    },
    {
      id: "sample-3",
      title: "Write comprehensive Vitest unit tests for every UI module",
      completed: false,
      priority: "medium",
      category: "Learning",
      dueDate: new Date(baseTime + 3 * 86_400_000).toISOString().slice(0, 10),
      createdAt: baseTime - 1000,
      updatedAt: baseTime - 1000,
    },
  ];
}
