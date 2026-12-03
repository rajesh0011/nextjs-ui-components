"use client";

import {
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCheck,
  ClipboardList,
  Flame,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import {
  TODO_STORAGE_KEY,
  calculateTodoStats,
  createSampleTodos,
  filterAndSortTodos,
  initialTodoState,
  isOverdue,
  parseStoredTodos,
  todoReducer,
} from "./todoReducer";
import {
  TODO_CATEGORIES,
  TODO_PRIORITIES,
  type TodoCategory,
  type TodoDraft,
  type TodoFilterStatus,
  type TodoItem,
  type TodoPriority,
  type TodoSortBy,
} from "./types";

const DEFAULT_DRAFT: TodoDraft = {
  title: "",
  priority: "medium",
  category: "Work",
  dueDate: "",
};

const PRIORITY_STYLES: Record<
  TodoPriority,
  { label: string; badge: string; dot: string }
> = {
  high: {
    label: "High",
    badge:
      "border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-300",
    dot: "bg-rose-500",
  },
  medium: {
    label: "Medium",
    badge:
      "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  low: {
    label: "Low",
    badge:
      "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    dot: "bg-sky-500",
  },
};

export function TodoApp() {
  const [state, dispatch] = useReducer(todoReducer, initialTodoState);
  const [draft, setDraft] = useState<TodoDraft>(DEFAULT_DRAFT);
  const [formError, setFormError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<string>("");
  const [hasHydrated, setHasHydrated] = useState(false);

  const [statusFilter, setStatusFilter] = useState<TodoFilterStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TodoPriority>(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<TodoSortBy>("newest");

  const inputRef = useRef<HTMLInputElement>(null);

  // Hydrate from localStorage on client mount
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(TODO_STORAGE_KEY);
      const parsed = parseStoredTodos(saved);
      if (parsed.length > 0) {
        dispatch({ type: "HYDRATE", payload: parsed });
      }
    } catch {
      // Ignore storage access failures in restricted environments
    } finally {
      setHasHydrated(true);
    }
  }, []);

  // Persist to localStorage after initial hydration
  useEffect(() => {
    if (!hasHydrated) return;
    try {
      window.localStorage.setItem(
        TODO_STORAGE_KEY,
        JSON.stringify(state.items)
      );
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [state.items, hasHydrated]);

  const stats = useMemo(() => calculateTodoStats(state.items), [state.items]);

  const visibleTodos = useMemo(
    () =>
      filterAndSortTodos(state.items, {
        status: statusFilter,
        priority: priorityFilter,
        search: searchQuery,
        sortBy,
      }),
    [state.items, statusFilter, priorityFilter, searchQuery, sortBy]
  );

  const isEditing = state.editingId !== null;
  const allCompleted = stats.total > 0 && stats.active === 0;
  const hasActiveFilters =
    statusFilter !== "all" ||
    priorityFilter !== "all" ||
    searchQuery.trim().length > 0;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = draft.title.trim();

    if (!trimmed) {
      setFormError("Please enter a task title before saving.");
      inputRef.current?.focus();
      return;
    }

    if (state.editingId) {
      dispatch({
        type: "UPDATE",
        payload: { id: state.editingId, changes: draft },
      });
      setAnnouncement(`Updated task "${trimmed}".`);
    } else {
      dispatch({ type: "ADD", payload: draft });
      setAnnouncement(`Added task "${trimmed}".`);
    }

    setDraft(DEFAULT_DRAFT);
    setFormError(null);
  };

  const handleStartEdit = (item: TodoItem) => {
    dispatch({ type: "START_EDIT", payload: { id: item.id } });
    setDraft({
      title: item.title,
      priority: item.priority,
      category: item.category,
      dueDate: item.dueDate,
    });
    setFormError(null);
    inputRef.current?.focus();
  };

  const handleCancelEdit = () => {
    dispatch({ type: "CANCEL_EDIT" });
    setDraft(DEFAULT_DRAFT);
    setFormError(null);
    setAnnouncement("Cancelled editing.");
  };

  const handleDelete = (item: TodoItem) => {
    if (state.editingId === item.id) {
      setDraft(DEFAULT_DRAFT);
      setFormError(null);
    }
    dispatch({ type: "DELETE", payload: { id: item.id } });
    setAnnouncement(`Deleted task "${item.title}".`);
  };

  const handleToggle = (item: TodoItem) => {
    dispatch({ type: "TOGGLE", payload: { id: item.id } });
    setAnnouncement(
      item.completed
        ? `Marked "${item.title}" as active.`
        : `Completed task "${item.title}".`
    );
  };

  const handleToggleAll = () => {
    dispatch({ type: "TOGGLE_ALL" });
    setAnnouncement(
      allCompleted
        ? "Marked all tasks as active."
        : "Marked all tasks as completed."
    );
  };

  const handleClearCompleted = () => {
    const completedCount = stats.completed;
    dispatch({ type: "CLEAR_COMPLETED" });
    if (
      state.editingId &&
      state.items.find((t) => t.id === state.editingId)?.completed
    ) {
      setDraft(DEFAULT_DRAFT);
    }
    setAnnouncement(`Cleared ${completedCount} completed tasks.`);
  };

  const handleLoadSamples = () => {
    dispatch({ type: "LOAD_SAMPLES", payload: createSampleTodos() });
    setAnnouncement("Loaded sample tasks.");
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && isEditing) {
      handleCancelEdit();
    }
  };

  const resetFilters = () => {
    setStatusFilter("all");
    setPriorityFilter("all");
    setSearchQuery("");
    setSortBy("newest");
  };

  return (
    <div className="space-y-6">
      {/* Screen-reader live region */}
      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>

      {/* Stats & Progress Overview */}
      <section aria-label="Task statistics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Total Tasks</span>
            <ClipboardList className="h-4 w-4 text-indigo-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground" data-testid="stat-total">
            {stats.total}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Active</span>
            <Sparkles className="h-4 w-4 text-sky-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground" data-testid="stat-active">
            {stats.active}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Completed</span>
            <CheckCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground" data-testid="stat-completed">
            {stats.completed}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>High Priority</span>
            <Flame className="h-4 w-4 text-rose-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground" data-testid="stat-high-priority">
            {stats.highPriorityActive}
          </p>
        </div>
      </section>

      {/* Progress Bar */}
      <div className="rounded-2xl border border-border bg-surface px-5 py-4 shadow-sm">
        <div className="flex items-center justify-between text-xs font-medium">
          <span className="text-muted-foreground">Completion Progress</span>
          <span className="font-semibold text-foreground">
            {stats.completionRate}% ({stats.completed}/{stats.total})
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Task completion progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={stats.completionRate}
          className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-surface-muted"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-sky-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${stats.completionRate}%` }}
          />
        </div>
      </div>

      {/* Main Two-Column Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Task Composer / Editor */}
        <section
          aria-labelledby="composer-heading"
          className="lg:col-span-4"
        >
          <form
            onSubmit={handleSubmit}
            noValidate
            className={`sticky top-24 rounded-2xl border bg-surface p-5 shadow-sm transition-colors ${
              isEditing
                ? "border-indigo-500/60 ring-2 ring-indigo-500/15"
                : "border-border"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="composer-heading"
                className="text-base font-bold text-foreground"
              >
                {isEditing ? "Edit Task" : "Add New Task"}
              </h2>
              {isEditing && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancel
                </button>
              )}
            </div>

            <div className="mt-4 space-y-4">
              {/* Title */}
              <div>
                <label
                  htmlFor="todo-title-input"
                  className="block text-xs font-semibold text-foreground"
                >
                  Task Title
                </label>
                <input
                  ref={inputRef}
                  id="todo-title-input"
                  type="text"
                  value={draft.title}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, title: e.target.value }));
                    if (formError) setFormError(null);
                  }}
                  onKeyDown={handleInputKeyDown}
                  placeholder="What needs to get done?"
                  aria-invalid={formError ? "true" : "false"}
                  aria-describedby={formError ? "todo-title-error" : undefined}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
                {formError && (
                  <p
                    id="todo-title-error"
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {formError}
                  </p>
                )}
              </div>

              {/* Priority */}
              <div>
                <span className="block text-xs font-semibold text-foreground">
                  Priority
                </span>
                <div
                  role="group"
                  aria-label="Task priority"
                  className="mt-1.5 grid grid-cols-3 gap-2"
                >
                  {TODO_PRIORITIES.map((level) => {
                    const selected = draft.priority === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, priority: level }))
                        }
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition-all cursor-pointer ${
                          selected
                            ? `${PRIORITY_STYLES[level].badge} ring-1 ring-current/25`
                            : "border-border bg-background text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${PRIORITY_STYLES[level].dot}`}
                        />
                        {level}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Category & Due Date */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <div>
                  <label
                    htmlFor="todo-category-select"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Category
                  </label>
                  <select
                    id="todo-category-select"
                    value={draft.category}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        category: e.target.value as TodoCategory,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20"
                  >
                    {TODO_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="todo-due-date"
                    className="block text-xs font-semibold text-foreground"
                  >
                    Due Date (Optional)
                  </label>
                  <input
                    id="todo-due-date"
                    type="date"
                    value={draft.dueDate}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, dueDate: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
              </div>

              {/* Submit Action */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground shadow-sm shadow-indigo-500/20 transition-all hover:opacity-95 cursor-pointer"
                >
                  {isEditing ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Save Changes
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Add Task
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* Right: Filters + Task List */}
        <section
          aria-labelledby="task-list-heading"
          className="space-y-4 lg:col-span-8"
        >
          <h2 id="task-list-heading" className="sr-only">
            Task list and filters
          </h2>

          {/* Filter & Search Toolbar */}
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks by title or category..."
                  aria-label="Search tasks"
                  className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Filter by priority"
                  value={priorityFilter}
                  onChange={(e) =>
                    setPriorityFilter(e.target.value as "all" | TodoPriority)
                  }
                  className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-foreground outline-none focus:border-accent"
                >
                  <option value="all">All Priorities</option>
                  <option value="high">High Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>

                <select
                  aria-label="Sort tasks"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as TodoSortBy)}
                  className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-foreground outline-none focus:border-accent"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="priority">Priority (High → Low)</option>
                  <option value="dueDate">Due Date</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3">
              <div
                role="group"
                aria-label="Filter by status"
                className="flex items-center gap-1.5"
              >
                {(
                  [
                    { key: "all", label: "All", count: stats.total },
                    { key: "active", label: "Active", count: stats.active },
                    {
                      key: "completed",
                      label: "Completed",
                      count: stats.completed,
                    },
                  ] as const
                ).map((tab) => {
                  const active = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStatusFilter(tab.key)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "bg-accent text-accent-foreground shadow-sm"
                          : "bg-surface-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {tab.label}
                      <span
                        className={`rounded-full px-1.5 py-0.25 text-[11px] ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-background text-muted-foreground"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {stats.total > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleAll}
                    className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-muted cursor-pointer"
                  >
                    {allCompleted ? "Mark all active" : "Complete all"}
                  </button>
                  {stats.completed > 0 && (
                    <button
                      type="button"
                      onClick={handleClearCompleted}
                      className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-500/20 dark:text-rose-300 cursor-pointer"
                    >
                      Clear completed
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Task Items or Empty States */}
          {state.items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                <ClipboardList className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-bold text-foreground">
                Your task list is empty
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                Add your first task using the form on the left, or load a few
                sample tasks to explore filtering, sorting, and editing.
              </p>
              <button
                type="button"
                onClick={handleLoadSamples}
                className="mt-5 inline-flex items-center gap-2 rounded-xl border border-border bg-surface-muted px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-accent/40 hover:bg-accent/10 hover:text-accent cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Load sample tasks
              </button>
            </div>
          ) : visibleTodos.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
              <h3 className="text-base font-bold text-foreground">
                No tasks match your filters
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Try adjusting your search query, status tab, or priority filter.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground transition-opacity hover:opacity-90 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <ul className="space-y-3" aria-label="Tasks">
              {visibleTodos.map((item) => {
                const editingThis = state.editingId === item.id;
                const overdue = isOverdue(item.dueDate, item.completed);
                const priorityStyle = PRIORITY_STYLES[item.priority];

                return (
                  <li
                    key={item.id}
                    className={`group flex flex-col gap-3 rounded-2xl border bg-surface p-4 shadow-sm transition-all sm:flex-row sm:items-center sm:justify-between ${
                      editingThis
                        ? "border-indigo-500/60 ring-2 ring-indigo-500/15"
                        : "border-border hover:border-border/80 hover:shadow"
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={item.completed}
                        aria-label={`Mark "${item.title}" as ${
                          item.completed ? "active" : "completed"
                        }`}
                        onClick={() => handleToggle(item)}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                          item.completed
                            ? "border-emerald-500 bg-emerald-500 text-white"
                            : "border-border bg-background text-transparent hover:border-indigo-500"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                      </button>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-semibold leading-snug break-words transition-colors ${
                            item.completed
                              ? "text-muted-foreground line-through"
                              : "text-foreground"
                          }`}
                        >
                          {item.title}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-medium">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 ${priorityStyle.badge}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${priorityStyle.dot}`}
                            />
                            {priorityStyle.label}
                          </span>

                          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-muted px-2 py-0.5 text-muted-foreground">
                            <Tag className="h-3 w-3" aria-hidden="true" />
                            {item.category}
                          </span>

                          {item.dueDate && (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 ${
                                overdue
                                  ? "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300"
                                  : "border-border bg-background text-muted-foreground"
                              }`}
                            >
                              <Calendar className="h-3 w-3" aria-hidden="true" />
                              {overdue ? `Overdue (${item.dueDate})` : item.dueDate}
                            </span>
                          )}

                          {editingThis && (
                            <span className="inline-flex items-center rounded-full bg-indigo-500/15 px-2 py-0.5 font-semibold text-indigo-600 dark:text-indigo-300">
                              Editing
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1.5 sm:shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(item)}
                        aria-label={`Edit "${item.title}"`}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-indigo-500/40 hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-300 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        aria-label={`Delete "${item.title}"`}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
