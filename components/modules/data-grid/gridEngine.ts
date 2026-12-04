import {
  DEPARTMENTS,
  EMPLOYEE_STATUSES,
  type Department,
  type EmployeeRecord,
  type EmployeeStatus,
  type GridFilters,
  type GridStats,
  type SortCriterion,
  type SortableColumn,
} from "./types";

const FIRST_NAMES = [
  "Aarav",
  "Priya",
  "Liam",
  "Sofia",
  "Noah",
  "Meera",
  "Elena",
  "Marcus",
  "Yuki",
  "Chloe",
  "Rohan",
  "Hannah",
  "Lucas",
  "Ananya",
  "Mateo",
  "Zara",
  "Daniel",
  "Kavya",
  "Oliver",
  "Nadia",
] as const;

const LAST_NAMES = [
  "Sharma",
  "Patel",
  "Chen",
  "Rodriguez",
  "Kim",
  "Nair",
  "Müller",
  "Okafor",
  "Tanaka",
  "Bennett",
  "Verma",
  "Lindqvist",
  "Silva",
  "Kapoor",
  "Brooks",
  "Al-Mansoor",
  "Kowalski",
  "Iyer",
  "Sinclair",
  "Dupont",
] as const;

const ROLES_BY_DEPARTMENT: Record<Department, readonly string[]> = {
  Engineering: [
    "Staff Frontend Engineer",
    "Senior Full-Stack Engineer",
    "Platform Architect",
    "QA Automation Lead",
  ],
  Design: [
    "Principal Product Designer",
    "Design Systems Lead",
    "UX Researcher",
    "Motion Designer",
  ],
  Product: [
    "Group Product Manager",
    "Technical PM",
    "Growth PM",
    "Product Analyst",
  ],
  Finance: [
    "FP&A Manager",
    "Senior Controller",
    "Treasury Analyst",
    "Revenue Ops Lead",
  ],
  Marketing: [
    "Demand Gen Lead",
    "Developer Advocate",
    "Content Strategist",
    "SEO Specialist",
  ],
  Operations: [
    "People Ops Partner",
    "BizOps Manager",
    "Security Compliance Lead",
    "Support Director",
  ],
};

const LOCATIONS = [
  "Bengaluru, IN",
  "San Francisco, US",
  "London, UK",
  "Berlin, DE",
  "Singapore, SG",
  "Toronto, CA",
  "Tokyo, JP",
  "Dubai, AE",
  "Sydney, AU",
  "Austin, US",
] as const;

// Deterministic PRNG (Mulberry32) so SSR & tests get consistent datasets
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateEmployeeDataset(count: number): EmployeeRecord[] {
  const safeCount = Math.max(0, Math.min(20_000, Math.floor(count)));
  const rand = createSeededRandom(20261205);
  const rows: EmployeeRecord[] = [];

  for (let i = 0; i < safeCount; i++) {
    const first = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)];
    const department = DEPARTMENTS[Math.floor(rand() * DEPARTMENTS.length)];
    const roleList = ROLES_BY_DEPARTMENT[department];
    const role = roleList[Math.floor(rand() * roleList.length)];
    const location = LOCATIONS[Math.floor(rand() * LOCATIONS.length)];

    // Weighted status: ~74% Active, 10% Contractor, 9% Probation, 7% On Leave
    const statusRoll = rand();
    let status: EmployeeStatus = EMPLOYEE_STATUSES[0];
    if (statusRoll > 0.93) status = "On Leave";
    else if (statusRoll > 0.84) status = "Probation";
    else if (statusRoll > 0.74) status = "Contractor";

    const deptBaseSalary: Record<Department, number> = {
      Engineering: 135_000,
      Product: 130_000,
      Design: 118_000,
      Finance: 115_000,
      Marketing: 102_000,
      Operations: 96_000,
    };

    const salary =
      Math.round((deptBaseSalary[department] + (rand() - 0.35) * 65_000) / 500) *
      500;
    const performance = Math.round((2.8 + rand() * 2.2) * 10) / 10;

    const year = 2020 + Math.floor(rand() * 7);
    const month = String(1 + Math.floor(rand() * 12)).padStart(2, "0");
    const day = String(1 + Math.floor(rand() * 28)).padStart(2, "0");

    const idNum = String(i + 1).padStart(4, "0");
    const emailHandle = `${first}.${last}.${i + 1}`
      .toLowerCase()
      .replace(/[^a-z0-9.]/g, "");

    rows.push({
      id: `EMP-${idNum}`,
      name: `${first} ${last}`,
      email: `${emailHandle}@acme-lab.io`,
      role,
      department,
      location,
      status,
      salary: Math.max(55_000, salary),
      performance: Math.min(5, Math.max(1, performance)),
      joinedDate: `${year}-${month}-${day}`,
    });
  }

  return rows;
}

export function toggleSortCriteria(
  current: readonly SortCriterion[],
  column: SortableColumn,
  multi: boolean
): SortCriterion[] {
  const existingIndex = current.findIndex((c) => c.column === column);

  if (!multi) {
    if (existingIndex === -1) {
      return [{ column, direction: "asc" }];
    }
    const existing = current[existingIndex];
    if (existing.direction === "asc") {
      return [{ column, direction: "desc" }];
    }
    return [];
  }

  // Multi-column sort: cycle asc -> desc -> remove while preserving other columns
  if (existingIndex === -1) {
    return [...current, { column, direction: "asc" }];
  }
  const existing = current[existingIndex];
  if (existing.direction === "asc") {
    return current.map((item, idx) =>
      idx === existingIndex ? { ...item, direction: "desc" } : item
    );
  }
  return current.filter((_, idx) => idx !== existingIndex);
}

export function applyFiltersAndSort(
  rows: readonly EmployeeRecord[],
  filters: GridFilters,
  sortCriteria: readonly SortCriterion[]
): EmployeeRecord[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = rows.filter((row) => {
    if (filters.department !== "All" && row.department !== filters.department) {
      return false;
    }
    if (filters.status !== "All" && row.status !== filters.status) {
      return false;
    }
    if (
      typeof filters.minSalary === "number" &&
      filters.minSalary > 0 &&
      row.salary < filters.minSalary
    ) {
      return false;
    }
    if (query) {
      const haystack =
        `${row.id} ${row.name} ${row.email} ${row.role} ${row.department} ${row.location}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  if (sortCriteria.length === 0) return filtered;

  return [...filtered].sort((a, b) => {
    for (const criterion of sortCriteria) {
      const { column, direction } = criterion;
      const valA = a[column];
      const valB = b[column];

      let cmp = 0;
      if (typeof valA === "number" && typeof valB === "number") {
        cmp = valA - valB;
      } else {
        cmp = String(valA).localeCompare(String(valB));
      }

      if (cmp !== 0) {
        return direction === "asc" ? cmp : -cmp;
      }
    }
    return 0;
  });
}

export function calculateGridStats(rows: readonly EmployeeRecord[]): GridStats {
  const total = rows.length;
  if (total === 0) {
    return {
      total: 0,
      activeCount: 0,
      activePercent: 0,
      averageSalary: 0,
      totalPayroll: 0,
      averagePerformance: 0,
    };
  }

  let activeCount = 0;
  let totalPayroll = 0;
  let totalPerformance = 0;

  for (const row of rows) {
    if (row.status === "Active") activeCount++;
    totalPayroll += row.salary;
    totalPerformance += row.performance;
  }

  return {
    total,
    activeCount,
    activePercent: Math.round((activeCount / total) * 100),
    averageSalary: Math.round(totalPayroll / total),
    totalPayroll,
    averagePerformance: Math.round((totalPerformance / total) * 100) / 100,
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRowsToCsv(
  rows: readonly EmployeeRecord[],
  visibleColumns: readonly SortableColumn[]
): string {
  const columns =
    visibleColumns.length > 0
      ? visibleColumns
      : (["id", "name", "department", "role", "status", "salary"] as const);

  const header = columns.join(",");
  const lines = rows.map((row) =>
    columns.map((col) => escapeCsvCell(row[col])).join(",")
  );
  return [header, ...lines].join("\n");
}
