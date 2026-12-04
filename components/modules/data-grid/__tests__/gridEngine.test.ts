import { describe, expect, it } from "vitest";
import {
  applyFiltersAndSort,
  calculateGridStats,
  exportRowsToCsv,
  generateEmployeeDataset,
  toggleSortCriteria,
} from "../gridEngine";
import type { EmployeeRecord } from "../types";

const SAMPLE_ROWS: EmployeeRecord[] = [
  {
    id: "EMP-0001",
    name: "Aarav Sharma",
    email: "aarav@acme.io",
    role: "Staff Frontend Engineer",
    department: "Engineering",
    location: "Bengaluru, IN",
    status: "Active",
    salary: 150_000,
    performance: 4.8,
    joinedDate: "2022-03-10",
  },
  {
    id: "EMP-0002",
    name: "Priya Patel",
    email: "priya@acme.io",
    role: "Principal Product Designer",
    department: "Design",
    location: "London, UK",
    status: "Active",
    salary: 140_000,
    performance: 4.6,
    joinedDate: "2021-07-15",
  },
  {
    id: "EMP-0003",
    name: "Liam Chen",
    email: "liam@acme.io",
    role: "Platform Architect",
    department: "Engineering",
    location: "San Francisco, US",
    status: "On Leave",
    salary: 180_000,
    performance: 4.2,
    joinedDate: "2020-11-01",
  },
];

describe("Data Grid engine (gridEngine)", () => {
  it("generates deterministic datasets at scale (50 and 5,000 rows)", () => {
    const runA = generateEmployeeDataset(50);
    const runB = generateEmployeeDataset(50);
    expect(runA).toHaveLength(50);
    expect(runA[0]).toEqual(runB[0]);

    const large = generateEmployeeDataset(5000);
    expect(large).toHaveLength(5000);
    expect(large[4999].id).toBe("EMP-5000");
  });

  it("cycles single-column and multi-column sort criteria cleanly", () => {
    const first = toggleSortCriteria([], "salary", false);
    expect(first).toEqual([{ column: "salary", direction: "asc" }]);

    const second = toggleSortCriteria(first, "salary", false);
    expect(second).toEqual([{ column: "salary", direction: "desc" }]);

    const cleared = toggleSortCriteria(second, "salary", false);
    expect(cleared).toEqual([]);

    const multi = toggleSortCriteria(first, "department", true);
    expect(multi).toEqual([
      { column: "salary", direction: "asc" },
      { column: "department", direction: "asc" },
    ]);
  });

  it("filters by search, department, and status, and applies multi-column sort", () => {
    const engOnly = applyFiltersAndSort(
      SAMPLE_ROWS,
      { search: "", department: "Engineering", status: "All" },
      [{ column: "salary", direction: "desc" }]
    );
    expect(engOnly.map((r) => r.id)).toEqual(["EMP-0003", "EMP-0001"]);

    const activeSearch = applyFiltersAndSort(
      SAMPLE_ROWS,
      { search: "london", department: "All", status: "Active" },
      []
    );
    expect(activeSearch.map((r) => r.id)).toEqual(["EMP-0002"]);

    const multiSorted = applyFiltersAndSort(
      SAMPLE_ROWS,
      { search: "", department: "All", status: "All" },
      [
        { column: "department", direction: "asc" },
        { column: "salary", direction: "asc" },
      ]
    );
    expect(multiSorted.map((r) => r.id)).toEqual([
      "EMP-0002",
      "EMP-0001",
      "EMP-0003",
    ]);
  });

  it("calculates summary statistics accurately including empty sets", () => {
    expect(calculateGridStats([])).toEqual({
      total: 0,
      activeCount: 0,
      activePercent: 0,
      averageSalary: 0,
      totalPayroll: 0,
      averagePerformance: 0,
    });

    const stats = calculateGridStats(SAMPLE_ROWS);
    expect(stats.total).toBe(3);
    expect(stats.activeCount).toBe(2);
    expect(stats.activePercent).toBe(67);
    expect(stats.totalPayroll).toBe(470_000);
    expect(stats.averageSalary).toBe(156_667);
  });

  it("exports CSV with proper quoting for cells containing commas", () => {
    const csv = exportRowsToCsv(SAMPLE_ROWS.slice(0, 1), [
      "id",
      "name",
      "location",
      "salary",
    ]);
    const lines = csv.split("\n");
    expect(lines[0]).toBe("id,name,location,salary");
    expect(lines[1]).toBe('EMP-0001,Aarav Sharma,"Bengaluru, IN",150000');
  });
});
