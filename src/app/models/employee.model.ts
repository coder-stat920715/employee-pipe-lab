export type NameFormat = 'FIRST_LAST' | 'LAST_FIRST';

export interface Employee {
  id: number;
  name: string; // raw backend string, intentionally mutable for the immutability lab
  department: string;
  region: string;
  role: string;
}

export interface DepartmentBadge {
  employeeId: number;
  department: string;
  label: string;
  costCenter: string;
}

export interface NetworkEntry {
  seq: number;
  at: number;
  source: string;
  url: string;
  duplicate: boolean;
}
