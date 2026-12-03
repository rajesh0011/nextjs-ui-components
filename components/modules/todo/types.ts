export type TodoPriority = "low" | "medium" | "high";

export type TodoCategory =
  | "Work"
  | "Personal"
  | "Learning"
  | "Shopping"
  | "Health";

export type TodoFilterStatus = "all" | "active" | "completed";

export type TodoSortBy = "newest" | "oldest" | "priority" | "dueDate";

export interface TodoItem {
  id: string;
  title: string;
  completed: boolean;
  priority: TodoPriority;
  category: TodoCategory;
  dueDate: string; // YYYY-MM-DD or ""
  createdAt: number;
  updatedAt: number;
}

export interface TodoDraft {
  title: string;
  priority: TodoPriority;
  category: TodoCategory;
  dueDate: string;
}

export interface TodoState {
  items: TodoItem[];
  editingId: string | null;
}

export type TodoAction =
  | { type: "HYDRATE"; payload: TodoItem[] }
  | { type: "ADD"; payload: TodoDraft; id?: string; now?: number }
  | {
      type: "UPDATE";
      payload: { id: string; changes: TodoDraft };
      now?: number;
    }
  | { type: "TOGGLE"; payload: { id: string }; now?: number }
  | { type: "DELETE"; payload: { id: string } }
  | { type: "START_EDIT"; payload: { id: string } }
  | { type: "CANCEL_EDIT" }
  | { type: "TOGGLE_ALL"; now?: number }
  | { type: "CLEAR_COMPLETED" }
  | { type: "LOAD_SAMPLES"; payload: TodoItem[] };

export interface TodoFilterOptions {
  status: TodoFilterStatus;
  priority: "all" | TodoPriority;
  search: string;
  sortBy: TodoSortBy;
}

export interface TodoStats {
  total: number;
  active: number;
  completed: number;
  highPriorityActive: number;
  completionRate: number;
}

export const TODO_CATEGORIES: readonly TodoCategory[] = [
  "Work",
  "Personal",
  "Learning",
  "Shopping",
  "Health",
];

export const TODO_PRIORITIES: readonly TodoPriority[] = [
  "low",
  "medium",
  "high",
];
