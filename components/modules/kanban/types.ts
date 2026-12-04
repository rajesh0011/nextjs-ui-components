export type KanbanColumnId = "backlog" | "in-progress" | "review" | "done";

export type KanbanPriority = "urgent" | "high" | "medium" | "low";

export interface KanbanCard {
  id: string;
  key: string; // e.g. UI-101
  title: string;
  description: string;
  columnId: KanbanColumnId;
  priority: KanbanPriority;
  assignee: string;
  points: number;
  tags: string[];
  createdAt: number;
}

export interface KanbanColumnConfig {
  id: KanbanColumnId;
  title: string;
  accentDot: string;
  wipLimit: number | null; // null = unlimited
}

export interface KanbanBoardState {
  columns: KanbanColumnConfig[];
  cards: KanbanCard[];
  nextKeyNumber: number;
}

export interface KanbanHistoryState {
  past: KanbanBoardState[];
  present: KanbanBoardState;
  future: KanbanBoardState[];
}

export interface KanbanCardDraft {
  title: string;
  description: string;
  columnId: KanbanColumnId;
  priority: KanbanPriority;
  assignee: string;
  points: number;
  tags: string[];
}

export type KanbanAction =
  | { type: "HYDRATE"; payload: KanbanBoardState }
  | { type: "ADD_CARD"; payload: KanbanCardDraft; id?: string; now?: number }
  | {
      type: "UPDATE_CARD";
      payload: { id: string; changes: Partial<KanbanCardDraft> };
    }
  | { type: "DELETE_CARD"; payload: { id: string } }
  | {
      type: "MOVE_CARD";
      payload: { cardId: string; toColumnId: KanbanColumnId; toIndex?: number };
    }
  | {
      type: "UPDATE_WIP_LIMIT";
      payload: { columnId: KanbanColumnId; wipLimit: number | null };
    }
  | { type: "UNDO" }
  | { type: "REDO" }
  | { type: "RESET_BOARD" };

export interface KanbanFilters {
  search: string;
  priority: "all" | KanbanPriority;
  tag: "all" | string;
}

export const KANBAN_PRIORITIES: readonly KanbanPriority[] = [
  "urgent",
  "high",
  "medium",
  "low",
];

export const KANBAN_COLUMN_ORDER: readonly KanbanColumnId[] = [
  "backlog",
  "in-progress",
  "review",
  "done",
];
