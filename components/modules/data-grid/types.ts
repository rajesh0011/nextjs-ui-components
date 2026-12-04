export type Department =
  | "Engineering"
  | "Design"
  | "Product"
  | "Finance"
  | "Marketing"
  | "Operations";

export type EmployeeStatus = "Active" | "On Leave" | "Contractor" | "Probation";

export interface EmployeeRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  department: Department;
  location: string;
  status: EmployeeStatus;
  salary: number;
  performance: number; // 1.0 - 5.0
  joinedDate: string; // YYYY-MM-DD
}

export type SortableColumn =
  | "id"
  | "name"
  | "department"
  | "role"
  | "location"
  | "status"
  | "salary"
  | "performance"
  | "joinedDate";

export type SortDirection = "asc" | "desc";

export interface SortCriterion {
  column: SortableColumn;
  direction: SortDirection;
}

export interface GridFilters {
  search: string;
  department: "All" | Department;
  status: "All" | EmployeeStatus;
  minSalary?: number;
}

export interface GridStats {
  total: number;
  activeCount: number;
  activePercent: number;
  averageSalary: number;
  totalPayroll: number;
  averagePerformance: number;
}

export const DEPARTMENTS: readonly Department[] = [
  "Engineering",
  "Design",
  "Product",
  "Finance",
  "Marketing",
  "Operations",
];

export const EMPLOYEE_STATUSES: readonly EmployeeStatus[] = [
  "Active",
  "On Leave",
  "Contractor",
  "Probation",
];

export const ALL_GRID_COLUMNS: readonly {
  id: SortableColumn;
  label: string;
  align?: "left" | "right";
}[] = [
  { id: "id", label: "ID" },
  { id: "name", label: "Employee" },
  { id: "department", label: "Department" },
  { id: "role", label: "Role" },
  { id: "location", label: "Location" },
  { id: "status", label: "Status" },
  { id: "salary", label: "Salary (USD)", align: "right" },
  { id: "performance", label: "Rating", align: "right" },
  { id: "joinedDate", label: "Joined" },
];
