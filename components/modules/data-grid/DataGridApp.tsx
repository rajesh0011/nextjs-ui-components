"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  FileJson,
  Pencil,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trash2,
  Users,
  X,
  Zap,
} from "lucide-react";
import {
  applyFiltersAndSort,
  calculateGridStats,
  exportRowsToCsv,
  generateEmployeeDataset,
  toggleSortCriteria,
} from "./gridEngine";
import {
  ALL_GRID_COLUMNS,
  DEPARTMENTS,
  EMPLOYEE_STATUSES,
  type Department,
  type EmployeeRecord,
  type EmployeeStatus,
  type SortCriterion,
  type SortableColumn,
} from "./types";

const DATASET_SIZES = [50, 500, 5000] as const;
const PAGE_SIZES = [15, 30, 50] as const;
const VIRTUAL_ROW_HEIGHT = 52;
const VIRTUAL_VIEWPORT_HEIGHT = 480;
const VIRTUAL_OVERSCAN = 6;

const STATUS_BADGE: Record<EmployeeStatus, string> = {
  Active:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  "On Leave":
    "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Contractor:
    "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  Probation:
    "border-purple-500/25 bg-purple-500/10 text-purple-700 dark:text-purple-300",
};

const USD_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const USD_COMPACT = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

export function DataGridApp() {
  const [datasetSize, setDatasetSize] = useState<(typeof DATASET_SIZES)[number]>(50);
  const [rows, setRows] = useState<EmployeeRecord[]>(() =>
    generateEmployeeDataset(50)
  );

  // Filters & Multi-column Sort
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<"All" | Department>(
    "All"
  );
  const [statusFilter, setStatusFilter] = useState<"All" | EmployeeStatus>(
    "All"
  );
  const [sortCriteria, setSortCriteria] = useState<SortCriterion[]>([
    { column: "salary", direction: "desc" },
  ]);

  // View Mode: Paginated vs Virtualized
  const [viewMode, setViewMode] = useState<"paginated" | "virtualized">(
    "paginated"
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<(typeof PAGE_SIZES)[number]>(15);
  const [scrollTop, setScrollTop] = useState(0);

  // Column visibility
  const [visibleColumns, setVisibleColumns] = useState<SortableColumn[]>(() =>
    ALL_GRID_COLUMNS.map((c) => c.id)
  );
  const [columnsMenuOpen, setColumnsMenuOpen] = useState(false);

  // Selection & Inline Editing
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    role: string;
    salary: number;
    status: EmployeeStatus;
  } | null>(null);
  const [notice, setNotice] = useState<string>("");

  const columnsMenuRef = useRef<HTMLDivElement>(null);

  // Debounce search input cleanly
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Close column visibility popover on outside click
  useEffect(() => {
    if (!columnsMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (
        columnsMenuRef.current &&
        !columnsMenuRef.current.contains(e.target as Node)
      ) {
        setColumnsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [columnsMenuOpen]);

  const processedRows = useMemo(
    () =>
      applyFiltersAndSort(
        rows,
        {
          search: debouncedSearch,
          department: departmentFilter,
          status: statusFilter,
        },
        sortCriteria
      ),
    [rows, debouncedSearch, departmentFilter, statusFilter, sortCriteria]
  );

  const stats = useMemo(
    () => calculateGridStats(processedRows),
    [processedRows]
  );

  const totalPages = Math.max(1, Math.ceil(processedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);

  // Virtualized window slicing
  const virtualWindow = useMemo(() => {
    const totalHeight = processedRows.length * VIRTUAL_ROW_HEIGHT;
    const startIndex = Math.max(
      0,
      Math.floor(scrollTop / VIRTUAL_ROW_HEIGHT) - VIRTUAL_OVERSCAN
    );
    const visibleCount =
      Math.ceil(VIRTUAL_VIEWPORT_HEIGHT / VIRTUAL_ROW_HEIGHT) +
      VIRTUAL_OVERSCAN * 2;
    const endIndex = Math.min(processedRows.length, startIndex + visibleCount);

    return {
      totalHeight,
      startIndex,
      endIndex,
      offsetTop: startIndex * VIRTUAL_ROW_HEIGHT,
      offsetBottom: Math.max(
        0,
        totalHeight - endIndex * VIRTUAL_ROW_HEIGHT
      ),
      items: processedRows.slice(startIndex, endIndex),
    };
  }, [processedRows, scrollTop]);

  const renderedRows = useMemo(() => {
    if (viewMode === "virtualized") {
      return virtualWindow.items;
    }
    const start = (safePage - 1) * pageSize;
    return processedRows.slice(start, start + pageSize);
  }, [viewMode, virtualWindow.items, processedRows, safePage, pageSize]);

  const activeColumns = useMemo(
    () => ALL_GRID_COLUMNS.filter((col) => visibleColumns.includes(col.id)),
    [visibleColumns]
  );

  const handleDatasetSizeChange = (nextSize: (typeof DATASET_SIZES)[number]) => {
    setDatasetSize(nextSize);
    setRows(generateEmployeeDataset(nextSize));
    setSelectedIds(new Set());
    setEditingRowId(null);
    setEditDraft(null);
    setPage(1);
    setScrollTop(0);
    if (nextSize >= 500) {
      setViewMode("virtualized");
    }
    setNotice(`Loaded ${nextSize.toLocaleString()} deterministic employee records.`);
  };

  const handleColumnSort = (column: SortableColumn, shiftKey: boolean) => {
    setSortCriteria((prev) => toggleSortCriteria(prev, column, shiftKey));
  };

  const handleToggleColumn = (column: SortableColumn) => {
    setVisibleColumns((prev) => {
      if (prev.includes(column)) {
        if (prev.length <= 2) return prev; // Keep at least 2 columns visible
        return prev.filter((c) => c !== column);
      }
      return ALL_GRID_COLUMNS.map((c) => c.id).filter(
        (id) => id === column || prev.includes(id)
      );
    });
  };

  const allRenderedSelected =
    renderedRows.length > 0 &&
    renderedRows.every((row) => selectedIds.has(row.id));

  const handleToggleSelectAllRendered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allRenderedSelected) {
        for (const row of renderedRows) next.delete(row.id);
      } else {
        for (const row of renderedRows) next.add(row.id);
      }
      return next;
    });
  };

  const handleToggleRowSelection = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkStatusUpdate = (nextStatus: EmployeeStatus) => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    setRows((prev) =>
      prev.map((row) =>
        selectedIds.has(row.id) ? { ...row, status: nextStatus } : row
      )
    );
    setSelectedIds(new Set());
    setNotice(`Updated ${count} selected row(s) to "${nextStatus}".`);
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    setRows((prev) => prev.filter((row) => !selectedIds.has(row.id)));
    if (editingRowId && selectedIds.has(editingRowId)) {
      setEditingRowId(null);
      setEditDraft(null);
    }
    setSelectedIds(new Set());
    setNotice(`Deleted ${count} selected row(s).`);
  };

  const handleStartEdit = (row: EmployeeRecord) => {
    setEditingRowId(row.id);
    setEditDraft({
      role: row.role,
      salary: row.salary,
      status: row.status,
    });
  };

  const handleSaveEdit = () => {
    if (!editingRowId || !editDraft) return;
    const trimmedRole = editDraft.role.trim();
    if (!trimmedRole) return;

    setRows((prev) =>
      prev.map((row) =>
        row.id === editingRowId
          ? {
              ...row,
              role: trimmedRole,
              salary: Math.max(30_000, Math.round(editDraft.salary)),
              status: editDraft.status,
            }
          : row
      )
    );
    setNotice(`Saved inline changes for ${editingRowId}.`);
    setEditingRowId(null);
    setEditDraft(null);
  };

  const handleCancelEdit = () => {
    setEditingRowId(null);
    setEditDraft(null);
  };

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const exportSet =
      selectedIds.size > 0
        ? processedRows.filter((r) => selectedIds.has(r.id))
        : processedRows;
    const csv = exportRowsToCsv(exportSet, visibleColumns);
    triggerDownload(csv, "enterprise-data-grid.csv", "text/csv;charset=utf-8;");
    setNotice(`Exported ${exportSet.length} rows to CSV.`);
  };

  const handleExportJson = () => {
    const exportSet =
      selectedIds.size > 0
        ? processedRows.filter((r) => selectedIds.has(r.id))
        : processedRows;
    triggerDownload(
      JSON.stringify(exportSet, null, 2),
      "enterprise-data-grid.json",
      "application/json"
    );
    setNotice(`Exported ${exportSet.length} rows to JSON.`);
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setDepartmentFilter("All");
    setStatusFilter("All");
    setSortCriteria([{ column: "salary", direction: "desc" }]);
    setPage(1);
    setScrollTop(0);
  };

  return (
    <div className="space-y-6">
      <div className="sr-only" role="status" aria-live="polite">
        {notice}
      </div>

      {/* KPI Metrics Row */}
      <section
        aria-label="Dataset summary metrics"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Matching Rows</span>
            <Users className="h-4 w-4 text-amber-500" aria-hidden="true" />
          </div>
          <p
            data-testid="grid-total-rows"
            className="mt-2 font-mono text-2xl font-bold text-foreground"
          >
            {stats.total.toLocaleString()}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {viewMode === "virtualized"
              ? `Rendering ${renderedRows.length} DOM rows (virtualized)`
              : `Page ${safePage} of ${totalPages}`}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Active Workforce</span>
            <Sparkles className="h-4 w-4 text-emerald-500" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-foreground">
            {stats.activePercent}%
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {stats.activeCount.toLocaleString()} active employees
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Average Salary</span>
            <Zap className="h-4 w-4 text-indigo-500" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-foreground">
            {USD_FORMATTER.format(stats.averageSalary)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Total payroll: {USD_COMPACT.format(stats.totalPayroll)}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Avg Rating</span>
            <Star className="h-4 w-4 text-amber-500" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-foreground">
            {stats.averagePerformance.toFixed(2)} / 5.0
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Multi-sort active: {sortCriteria.length} col(s)
          </p>
        </div>
      </section>

      {/* Toolbar: Dataset Scale, Filters, Columns, Export */}
      <section
        aria-label="Data grid controls"
        className="space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-sm"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search + Facets */}
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, ID, role, location..."
                aria-label="Search employee records"
                className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </div>

            <select
              aria-label="Filter by department"
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value as "All" | Department);
                setPage(1);
              }}
              className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-foreground outline-none focus:border-accent"
            >
              <option value="All">All Departments</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "All" | EmployeeStatus);
                setPage(1);
              }}
              className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-foreground outline-none focus:border-accent"
            >
              <option value="All">All Statuses</option>
              {EMPLOYEE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {/* Right Controls: Column Picker & Exports */}
          <div className="flex flex-wrap items-center gap-2">
            <div ref={columnsMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={columnsMenuOpen}
                onClick={() => setColumnsMenuOpen((open) => !open)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted cursor-pointer"
              >
                <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                Columns ({visibleColumns.length})
              </button>

              {columnsMenuOpen && (
                <div className="absolute right-0 z-30 mt-2 w-52 rounded-2xl border border-border bg-surface p-2 shadow-xl">
                  <p className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Toggle Columns
                  </p>
                  {ALL_GRID_COLUMNS.map((col) => {
                    const checked = visibleColumns.includes(col.id);
                    return (
                      <label
                        key={col.id}
                        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleColumn(col.id)}
                          className="h-3.5 w-3.5 accent-indigo-600"
                        />
                        {col.label}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              CSV
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-surface-muted cursor-pointer"
            >
              <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
              JSON
            </button>
          </div>
        </div>

        {/* Scale Switcher & Render Mode */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-muted-foreground">
              Dataset Scale:
            </span>
            <div
              role="group"
              aria-label="Dataset row count"
              className="inline-flex rounded-xl border border-border bg-surface-muted p-0.5"
            >
              {DATASET_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  aria-pressed={datasetSize === size}
                  onClick={() => handleDatasetSizeChange(size)}
                  className={`rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                    datasetSize === size
                      ? "bg-surface text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {size.toLocaleString()} rows
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Table rendering mode"
              className="inline-flex rounded-xl border border-border bg-surface-muted p-0.5"
            >
              {(["paginated", "virtualized"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={viewMode === mode}
                  onClick={() => setViewMode(mode)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    viewMode === mode
                      ? "bg-accent text-accent-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground">
            Tip: Hold <kbd className="rounded border border-border bg-surface-muted px-1.5 py-0.5 font-mono text-[10px]">Shift</kbd> + Click headers for multi-column sorting.
          </p>
        </div>

        {/* Bulk Selection Banner */}
        {selectedIds.size > 0 && (
          <div
            data-testid="bulk-action-bar"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2.5 text-xs"
          >
            <span className="font-semibold text-indigo-700 dark:text-indigo-200">
              {selectedIds.size} row(s) selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleBulkStatusUpdate("Active")}
                className="rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-200 cursor-pointer"
              >
                Mark Active
              </button>
              <button
                type="button"
                onClick={() => handleBulkStatusUpdate("On Leave")}
                className="rounded-lg border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 font-semibold text-amber-700 hover:bg-amber-500/25 dark:text-amber-200 cursor-pointer"
              >
                Mark On Leave
              </button>
              <button
                type="button"
                onClick={handleBulkDelete}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/15 px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-500/25 dark:text-rose-200 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete Selected
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="rounded-lg px-2 py-1 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Main Data Table */}
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        {processedRows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-base font-bold text-foreground">
              No matching records found
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Adjust your search query or faceted department/status filters.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:opacity-90 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset filters
            </button>
          </div>
        ) : (
          <div
            onScroll={
              viewMode === "virtualized"
                ? (e) => setScrollTop(e.currentTarget.scrollTop)
                : undefined
            }
            style={
              viewMode === "virtualized"
                ? { maxHeight: `${VIRTUAL_VIEWPORT_HEIGHT}px`, overflowY: "auto" }
                : undefined
            }
            className="overflow-x-auto"
          >
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-border bg-surface-muted/95 backdrop-blur-xs">
                <tr>
                  <th className="w-10 px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      aria-label="Select all visible rows"
                      checked={allRenderedSelected}
                      onChange={handleToggleSelectAllRendered}
                      className="h-3.5 w-3.5 accent-indigo-600 cursor-pointer"
                    />
                  </th>
                  {activeColumns.map((col) => {
                    const sortIdx = sortCriteria.findIndex(
                      (c) => c.column === col.id
                    );
                    const sortItem = sortIdx >= 0 ? sortCriteria[sortIdx] : null;

                    return (
                      <th
                        key={col.id}
                        aria-sort={
                          sortItem
                            ? sortItem.direction === "asc"
                              ? "ascending"
                              : "descending"
                            : "none"
                        }
                        className={`px-3 py-3 font-semibold uppercase tracking-wider text-muted-foreground ${
                          col.align === "right" ? "text-right" : "text-left"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={(e) => handleColumnSort(col.id, e.shiftKey)}
                          className={`inline-flex items-center gap-1 hover:text-foreground cursor-pointer ${
                            col.align === "right" ? "flex-row-reverse" : ""
                          }`}
                        >
                          <span>{col.label}</span>
                          {sortItem ? (
                            <span className="inline-flex items-center gap-0.5 text-accent">
                              {sortItem.direction === "asc" ? (
                                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {sortCriteria.length > 1 && (
                                <span className="font-mono text-[10px]">
                                  {sortIdx + 1}
                                </span>
                              )}
                            </span>
                          ) : (
                            <ArrowUpDown
                              className="h-3 w-3 opacity-40"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </th>
                    );
                  })}
                  <th className="w-24 px-3 py-3 text-right font-semibold uppercase tracking-wider text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border/70">
                {viewMode === "virtualized" && virtualWindow.offsetTop > 0 && (
                  <tr aria-hidden="true">
                    <td
                      colSpan={activeColumns.length + 2}
                      style={{ height: `${virtualWindow.offsetTop}px`, padding: 0 }}
                    />
                  </tr>
                )}

                {renderedRows.map((row) => {
                  const isSelected = selectedIds.has(row.id);
                  const isEditing = editingRowId === row.id && editDraft !== null;

                  return (
                    <tr
                      key={row.id}
                      style={
                        viewMode === "virtualized"
                          ? { height: `${VIRTUAL_ROW_HEIGHT}px` }
                          : undefined
                      }
                      className={`transition-colors ${
                        isEditing
                          ? "bg-indigo-500/8"
                          : isSelected
                            ? "bg-indigo-500/5"
                            : "hover:bg-surface-muted/40"
                      }`}
                    >
                      <td className="px-3 py-2.5 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Select ${row.name}`}
                          checked={isSelected}
                          onChange={() => handleToggleRowSelection(row.id)}
                          className="h-3.5 w-3.5 accent-indigo-600 cursor-pointer"
                        />
                      </td>

                      {activeColumns.map((col) => {
                        if (col.id === "id") {
                          return (
                            <td
                              key={col.id}
                              className="px-3 py-2.5 font-mono text-[11px] font-semibold text-muted-foreground"
                            >
                              {row.id}
                            </td>
                          );
                        }
                        if (col.id === "name") {
                          return (
                            <td key={col.id} className="px-3 py-2.5">
                              <div className="font-semibold text-foreground">
                                {row.name}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {row.email}
                              </div>
                            </td>
                          );
                        }
                        if (col.id === "department") {
                          return (
                            <td key={col.id} className="px-3 py-2.5 text-foreground">
                              {row.department}
                            </td>
                          );
                        }
                        if (col.id === "role") {
                          return (
                            <td key={col.id} className="px-3 py-2.5 text-foreground">
                              {isEditing ? (
                                <input
                                  type="text"
                                  aria-label={`Edit role for ${row.name}`}
                                  value={editDraft.role}
                                  onChange={(e) =>
                                    setEditDraft((prev) =>
                                      prev ? { ...prev, role: e.target.value } : prev
                                    )
                                  }
                                  className="w-40 rounded-lg border border-accent bg-background px-2 py-1 text-xs text-foreground outline-none"
                                />
                              ) : (
                                row.role
                              )}
                            </td>
                          );
                        }
                        if (col.id === "location") {
                          return (
                            <td
                              key={col.id}
                              className="px-3 py-2.5 text-muted-foreground"
                            >
                              {row.location}
                            </td>
                          );
                        }
                        if (col.id === "status") {
                          return (
                            <td key={col.id} className="px-3 py-2.5">
                              {isEditing ? (
                                <select
                                  aria-label={`Edit status for ${row.name}`}
                                  value={editDraft.status}
                                  onChange={(e) =>
                                    setEditDraft((prev) =>
                                      prev
                                        ? {
                                            ...prev,
                                            status: e.target.value as EmployeeStatus,
                                          }
                                        : prev
                                    )
                                  }
                                  className="rounded-lg border border-accent bg-background px-2 py-1 text-xs text-foreground outline-none"
                                >
                                  {EMPLOYEE_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <span
                                  className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                                    STATUS_BADGE[row.status]
                                  }`}
                                >
                                  {row.status}
                                </span>
                              )}
                            </td>
                          );
                        }
                        if (col.id === "salary") {
                          return (
                            <td
                              key={col.id}
                              className="px-3 py-2.5 text-right font-mono font-semibold text-foreground"
                            >
                              {isEditing ? (
                                <input
                                  type="number"
                                  aria-label={`Edit salary for ${row.name}`}
                                  value={editDraft.salary}
                                  onChange={(e) =>
                                    setEditDraft((prev) =>
                                      prev
                                        ? {
                                            ...prev,
                                            salary: Number(e.target.value) || 0,
                                          }
                                        : prev
                                    )
                                  }
                                  className="w-24 rounded-lg border border-accent bg-background px-2 py-1 text-right font-mono text-xs text-foreground outline-none"
                                />
                              ) : (
                                USD_FORMATTER.format(row.salary)
                              )}
                            </td>
                          );
                        }
                        if (col.id === "performance") {
                          return (
                            <td
                              key={col.id}
                              className="px-3 py-2.5 text-right font-mono text-foreground"
                            >
                              <span className="inline-flex items-center gap-1">
                                <Star
                                  className="h-3 w-3 fill-amber-400 text-amber-400"
                                  aria-hidden="true"
                                />
                                {row.performance.toFixed(1)}
                              </span>
                            </td>
                          );
                        }
                        return (
                          <td
                            key={col.id}
                            className="px-3 py-2.5 font-mono text-muted-foreground"
                          >
                            {row.joinedDate}
                          </td>
                        );
                      })}

                      <td className="px-3 py-2.5 text-right">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={handleSaveEdit}
                              aria-label={`Save changes for ${row.name}`}
                              className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700 cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelEdit}
                              aria-label={`Cancel editing ${row.name}`}
                              className="rounded-lg border border-border bg-background p-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStartEdit(row)}
                            aria-label={`Edit ${row.name}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            Edit
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {viewMode === "virtualized" && virtualWindow.offsetBottom > 0 && (
                  <tr aria-hidden="true">
                    <td
                      colSpan={activeColumns.length + 2}
                      style={{ height: `${virtualWindow.offsetBottom}px`, padding: 0 }}
                    />
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer: Pagination Controls */}
        {processedRows.length > 0 && viewMode === "paginated" && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-muted/40 px-4 py-3 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <span>Rows per page:</span>
              <select
                aria-label="Rows per page"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(
                    Number(e.target.value) as (typeof PAGE_SIZES)[number]
                  );
                  setPage(1);
                }}
                className="rounded-lg border border-border bg-background px-2 py-1 text-xs font-medium text-foreground outline-none"
              >
                {PAGE_SIZES.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
              <span>
                Showing {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, processedRows.length)} of{" "}
                {processedRows.length.toLocaleString()}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 font-medium text-foreground disabled:opacity-40 hover:bg-surface-muted cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Prev
              </button>
              <span className="px-2 font-mono font-semibold text-foreground">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1.5 font-medium text-foreground disabled:opacity-40 hover:bg-surface-muted cursor-pointer"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
