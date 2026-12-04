"use client";

import {
  useEffect,
  useMemo,
  useReducer,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  GripVertical,
  Pencil,
  Plus,
  Redo2,
  RotateCcw,
  Search,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import {
  KANBAN_STORAGE_KEY,
  createInitialKanbanHistory,
  filterKanbanCards,
  getAdjacentColumnId,
  kanbanHistoryReducer,
  parseStoredKanbanState,
} from "./kanbanReducer";
import {
  KANBAN_PRIORITIES,
  type KanbanCard,
  type KanbanCardDraft,
  type KanbanColumnId,
  type KanbanPriority,
} from "./types";

const PRIORITY_STYLES: Record<KanbanPriority, string> = {
  urgent: "border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300",
  high: "border-orange-500/30 bg-orange-500/15 text-orange-700 dark:text-orange-300",
  medium: "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300",
  low: "border-sky-500/30 bg-sky-500/15 text-sky-700 dark:text-sky-300",
};

const EMPTY_DRAFT: KanbanCardDraft = {
  title: "",
  description: "",
  columnId: "backlog",
  priority: "medium",
  assignee: "",
  points: 3,
  tags: [],
};

export function KanbanBoard() {
  const [history, dispatch] = useReducer(
    kanbanHistoryReducer,
    undefined,
    createInitialKanbanHistory
  );
  const [hasHydrated, setHasHydrated] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<"all" | KanbanPriority>(
    "all"
  );
  const [tagFilter, setTagFilter] = useState<"all" | string>("all");

  // Drag & Drop UI state
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<KanbanColumnId | null>(
    null
  );

  // Create / Edit Modal
  const [modalMode, setModalMode] = useState<"closed" | "create" | "edit">(
    "closed"
  );
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [draft, setDraft] = useState<KanbanCardDraft>(EMPTY_DRAFT);
  const [tagsInput, setTagsInput] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const { present } = history;
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  // Hydrate persisted board safely on mount
  useEffect(() => {
    try {
      const saved = parseStoredKanbanState(
        window.localStorage.getItem(KANBAN_STORAGE_KEY)
      );
      if (saved) {
        dispatch({ type: "HYDRATE", payload: saved });
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHasHydrated(true);
    }
  }, []);

  // Persist changes after hydration
  useEffect(() => {
    if (!hasHydrated) return;
    try {
      window.localStorage.setItem(KANBAN_STORAGE_KEY, JSON.stringify(present));
    } catch {
      // Ignore storage quota errors
    }
  }, [present, hasHydrated]);

  // Global Undo/Redo keyboard shortcuts (Ctrl+Z / Ctrl+Y / Cmd+Shift+Z)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) {
          dispatch({ type: "REDO" });
        } else {
          dispatch({ type: "UNDO" });
        }
      } else if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "y"
      ) {
        event.preventDefault();
        dispatch({ type: "REDO" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const card of present.cards) {
      for (const tag of card.tags) set.add(tag);
    }
    return Array.from(set).sort();
  }, [present.cards]);

  const filteredCards = useMemo(
    () =>
      filterKanbanCards(present.cards, {
        search,
        priority: priorityFilter,
        tag: tagFilter,
      }),
    [present.cards, search, priorityFilter, tagFilter]
  );

  const boardStats = useMemo(() => {
    const total = present.cards.length;
    const done = present.cards.filter((c) => c.columnId === "done").length;
    const inProgress = present.cards.filter(
      (c) => c.columnId === "in-progress"
    ).length;
    const totalPoints = present.cards.reduce((sum, c) => sum + c.points, 0);
    const donePoints = present.cards
      .filter((c) => c.columnId === "done")
      .reduce((sum, c) => sum + c.points, 0);

    return {
      total,
      done,
      inProgress,
      completionPercent: total > 0 ? Math.round((done / total) * 100) : 0,
      totalPoints,
      donePoints,
    };
  }, [present.cards]);

  const openCreateModal = (columnId: KanbanColumnId = "backlog") => {
    setModalMode("create");
    setEditingCardId(null);
    setDraft({ ...EMPTY_DRAFT, columnId });
    setTagsInput("");
    setFormError(null);
  };

  const openEditModal = (card: KanbanCard) => {
    setModalMode("edit");
    setEditingCardId(card.id);
    setDraft({
      title: card.title,
      description: card.description,
      columnId: card.columnId,
      priority: card.priority,
      assignee: card.assignee,
      points: card.points,
      tags: card.tags,
    });
    setTagsInput(card.tags.join(", "));
    setFormError(null);
  };

  const closeModal = () => {
    setModalMode("closed");
    setEditingCardId(null);
    setFormError(null);
  };

  const handleSaveCard = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedTitle = draft.title.trim();
    if (!trimmedTitle) {
      setFormError("Card title is required.");
      return;
    }

    const parsedTags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    if (modalMode === "edit" && editingCardId) {
      dispatch({
        type: "UPDATE_CARD",
        payload: {
          id: editingCardId,
          changes: { ...draft, title: trimmedTitle, tags: parsedTags },
        },
      });
      setAnnouncement(`Updated card "${trimmedTitle}".`);
    } else {
      dispatch({
        type: "ADD_CARD",
        payload: { ...draft, title: trimmedTitle, tags: parsedTags },
      });
      setAnnouncement(`Created card "${trimmedTitle}".`);
    }

    closeModal();
  };

  const handleMoveCard = (
    card: KanbanCard,
    toColumnId: KanbanColumnId
  ) => {
    if (card.columnId === toColumnId) return;
    dispatch({
      type: "MOVE_CARD",
      payload: { cardId: card.id, toColumnId, toIndex: 0 },
    });
    setAnnouncement(`Moved "${card.title}" to ${toColumnId}.`);
  };

  const handleDragStart = (event: DragEvent<HTMLElement>, cardId: string) => {
    setDraggedCardId(cardId);
    event.dataTransfer.setData("text/plain", cardId);
    event.dataTransfer.effectAllowed = "move";
  };

  const handleColumnDragOver = (
    event: DragEvent<HTMLElement>,
    columnId: KanbanColumnId
  ) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (dragOverColumn !== columnId) {
      setDragOverColumn(columnId);
    }
  };

  const handleColumnDrop = (
    event: DragEvent<HTMLElement>,
    columnId: KanbanColumnId
  ) => {
    event.preventDefault();
    const cardId =
      event.dataTransfer.getData("text/plain") || draggedCardId;
    if (cardId) {
      dispatch({
        type: "MOVE_CARD",
        payload: { cardId, toColumnId: columnId, toIndex: 0 },
      });
      setAnnouncement(`Dropped card into ${columnId}.`);
    }
    setDraggedCardId(null);
    setDragOverColumn(null);
  };

  const getInitials = (name: string) =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?";

  return (
    <div className="space-y-6">
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>

      {/* Top Board Summary & Controls */}
      <section
        aria-label="Kanban board toolbar"
        className="space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-sm"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Stats pills */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              data-testid="kanban-total-cards"
              className="rounded-full border border-border bg-surface-muted px-3 py-1 font-semibold text-foreground"
            >
              {boardStats.total} Tasks
            </span>
            <span className="rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 font-semibold text-indigo-700 dark:text-indigo-300">
              {boardStats.inProgress} In Progress
            </span>
            <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-700 dark:text-emerald-300">
              {boardStats.completionPercent}% Done ({boardStats.donePoints}/
              {boardStats.totalPoints} pts)
            </span>
          </div>

          {/* Primary Actions: Undo, Redo, Reset, New Card */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                dispatch({ type: "UNDO" });
                setAnnouncement("Undid last board action.");
              }}
              disabled={!canUndo}
              aria-label="Undo last action"
              title="Undo (Ctrl+Z)"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              Undo
            </button>

            <button
              type="button"
              onClick={() => {
                dispatch({ type: "REDO" });
                setAnnouncement("Redid board action.");
              }}
              disabled={!canRedo}
              aria-label="Redo last undone action"
              title="Redo (Ctrl+Y)"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted disabled:opacity-40 cursor-pointer"
            >
              <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
              Redo
            </button>

            <button
              type="button"
              onClick={() => {
                dispatch({ type: "RESET_BOARD" });
                setAnnouncement("Reset board to default sample tasks.");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>

            <button
              type="button"
              onClick={() => openCreateModal("backlog")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-foreground shadow-xs transition-opacity hover:opacity-95 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Task
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col gap-2.5 border-t border-border/70 pt-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter cards by key, title, assignee..."
              aria-label="Filter kanban cards"
              className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </div>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as "all" | KanbanPriority)
            }
            className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-foreground outline-none focus:border-accent"
          >
            <option value="all">All Priorities</option>
            {KANBAN_PRIORITIES.map((p) => (
              <option key={p} value={p} className="capitalize">
                {p.charAt(0).toUpperCase() + p.slice(1)} Priority
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by tag"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-foreground outline-none focus:border-accent"
          >
            <option value="all">All Tags</option>
            {allTags.map((tag) => (
              <option key={tag} value={tag}>
                #{tag}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Four-Column Kanban Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {present.columns.map((column) => {
          const allColumnCards = present.cards.filter(
            (c) => c.columnId === column.id
          );
          const visibleColumnCards = filteredCards.filter(
            (c) => c.columnId === column.id
          );
          const isOverWip =
            column.wipLimit !== null && allColumnCards.length > column.wipLimit;
          const isDropTarget = dragOverColumn === column.id;

          return (
            <section
              key={column.id}
              data-testid={`kanban-column-${column.id}`}
              aria-label={`${column.title} column`}
              onDragOver={(e) => handleColumnDragOver(e, column.id)}
              onDragLeave={() => {
                if (dragOverColumn === column.id) setDragOverColumn(null);
              }}
              onDrop={(e) => handleColumnDrop(e, column.id)}
              className={`flex min-h-[420px] flex-col rounded-2xl border p-3.5 transition-all ${
                isDropTarget
                  ? "border-accent bg-accent/5 ring-2 ring-accent/25"
                  : isOverWip
                    ? "border-rose-500/40 bg-rose-500/5"
                    : "border-border bg-surface-muted/45"
              }`}
            >
              {/* Column Header */}
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${column.accentDot}`}
                  />
                  <h2 className="truncate text-sm font-bold text-foreground">
                    {column.title}
                  </h2>
                  <span className="rounded-full bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground border border-border">
                    {allColumnCards.length}
                    {column.wipLimit !== null ? `/${column.wipLimit}` : ""}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => openCreateModal(column.id)}
                  aria-label={`Add task to ${column.title}`}
                  className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-surface hover:text-foreground cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* WIP Overload Warning */}
              {isOverWip && (
                <div
                  role="alert"
                  className="mb-3 flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300"
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  WIP limit exceeded ({allColumnCards.length}/{column.wipLimit})
                </div>
              )}

              {/* Column Cards */}
              <div className="flex-1 space-y-3">
                {visibleColumnCards.length === 0 ? (
                  <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-border/80 bg-surface/50 px-3 text-center text-xs text-muted-foreground">
                    Drop cards here or click + to add
                  </div>
                ) : (
                  visibleColumnCards.map((card) => {
                    const prevCol = getAdjacentColumnId(card.columnId, "prev");
                    const nextCol = getAdjacentColumnId(card.columnId, "next");

                    return (
                      <article
                        key={card.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, card.id)}
                        onDragEnd={() => {
                          setDraggedCardId(null);
                          setDragOverColumn(null);
                        }}
                        className={`group rounded-xl border border-border bg-surface p-3.5 shadow-xs transition-all hover:border-accent/40 hover:shadow-sm ${
                          draggedCardId === card.id ? "opacity-50 scale-[0.98]" : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <GripVertical
                              className="h-3.5 w-3.5 cursor-grab text-muted-foreground/60"
                              aria-hidden="true"
                            />
                            <span className="font-mono text-[11px] font-bold text-muted-foreground">
                              {card.key}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize ${
                                PRIORITY_STYLES[card.priority]
                              }`}
                            >
                              {card.priority}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(card)}
                              aria-label={`Edit ${card.title}`}
                              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                dispatch({
                                  type: "DELETE_CARD",
                                  payload: { id: card.id },
                                });
                                setAnnouncement(`Deleted card "${card.title}".`);
                              }}
                              aria-label={`Delete ${card.title}`}
                              className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <h3 className="mt-2 text-sm font-semibold leading-snug text-foreground">
                          {card.title}
                        </h3>
                        {card.description && (
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                            {card.description}
                          </p>
                        )}

                        {card.tags.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1">
                            {card.tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-md bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5">
                          <div className="flex items-center gap-2">
                            <span
                              title={card.assignee}
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500/15 font-mono text-[10px] font-bold text-indigo-700 dark:text-indigo-300"
                            >
                              {getInitials(card.assignee)}
                            </span>
                            <span className="rounded-md bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
                              {card.points} pts
                            </span>
                          </div>

                          {/* Accessible Keyboard Column Move Controls */}
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={!prevCol}
                              onClick={() =>
                                prevCol && handleMoveCard(card, prevCol)
                              }
                              aria-label={`Move "${card.title}" left`}
                              className="rounded-md border border-border bg-background p-1 text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={!nextCol}
                              onClick={() =>
                                nextCol && handleMoveCard(card, nextCol)
                              }
                              aria-label={`Move "${card.title}" right`}
                              className="rounded-md border border-border bg-background p-1 text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Create / Edit Task Modal */}
      {modalMode !== "closed" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="kanban-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="kanban-modal-title"
                className="text-base font-bold text-foreground"
              >
                {modalMode === "edit" ? "Edit Task Card" : "Create New Task"}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-lg p-1 text-muted-foreground hover:bg-surface-muted hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveCard} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="kanban-card-title"
                  className="block text-xs font-semibold text-foreground"
                >
                  Title
                </label>
                <input
                  id="kanban-card-title"
                  type="text"
                  value={draft.title}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, title: e.target.value }));
                    if (formError) setFormError(null);
                  }}
                  placeholder="e.g. Build accessible keyboard shortcuts"
                  autoFocus
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
                />
                {formError && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {formError}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="kanban-card-desc"
                  className="block text-xs font-semibold text-foreground"
                >
                  Description
                </label>
                <textarea
                  id="kanban-card-desc"
                  rows={3}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Add implementation details or acceptance criteria..."
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="kanban-card-col"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Column
                  </label>
                  <select
                    id="kanban-card-col"
                    value={draft.columnId}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        columnId: e.target.value as KanbanColumnId,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs text-foreground outline-none focus:border-accent"
                  >
                    {present.columns.map((col) => (
                      <option key={col.id} value={col.id}>
                        {col.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="kanban-card-priority"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Priority
                  </label>
                  <select
                    id="kanban-card-priority"
                    value={draft.priority}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        priority: e.target.value as KanbanPriority,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs text-foreground outline-none focus:border-accent"
                  >
                    {KANBAN_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p.charAt(0).toUpperCase() + p.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="kanban-card-points"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Story Points
                  </label>
                  <input
                    id="kanban-card-points"
                    type="number"
                    min={1}
                    max={21}
                    value={draft.points}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        points: Number(e.target.value) || 1,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-border bg-background px-2.5 py-2 font-mono text-xs text-foreground outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="kanban-card-assignee"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Assignee
                  </label>
                  <input
                    id="kanban-card-assignee"
                    type="text"
                    value={draft.assignee}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, assignee: e.target.value }))
                    }
                    placeholder="e.g. Priya P."
                    className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label
                    htmlFor="kanban-card-tags"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Tags (comma separated)
                  </label>
                  <input
                    id="kanban-card-tags"
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="UI, Performance"
                    className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-surface-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:opacity-95 cursor-pointer"
                >
                  {modalMode === "edit" ? "Save Changes" : "Create Card"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
