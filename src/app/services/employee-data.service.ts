import { Injectable, signal } from '@angular/core';
import { Employee } from '../models/employee.model';

const FIRST_NAMES = ['john', 'jane', 'michael', 'sarah', 'david', 'emily', 'robert', 'olivia', 'james', 'sophia',
  'william', 'ava', 'daniel', 'mia', 'thomas', 'grace', 'henry', 'chloe', 'oliver', 'priya', 'arjun', 'mei',
  'carlos', 'fatima', 'yusuf', 'ingrid', 'lars', 'amara', 'diego', 'hana'];
const MIDDLE_NAMES = ['michael', 'anne', 'lee', 'marie', 'james', 'rose', 'paul', 'jean'];
const LAST_NAMES = ['doe', 'smith', 'johnson', 'williams', 'brown', 'jones', 'garcia', 'miller', 'davis',
  'rodriguez', 'martinez', "o'connor", 'smith-jones', 'wilson', 'anderson', 'taylor', 'thomas', 'moore',
  'jackson', 'martin', 'lee', 'perez', 'thompson', 'white', 'harris', 'nguyen', 'patel', 'khan', 'kim', 'rossi'];
const DEPARTMENTS = ['Treasury', 'Risk', 'Compliance', 'Operations', 'Technology', 'Wealth Management',
  'Audit', 'Client Services'];
const REGIONS = ['North America', 'EMEA', 'APAC', 'LATAM', 'Nordics'];
const ROLES = ['Analyst', 'Associate', 'Senior Associate', 'Vice President', 'Director', 'Manager',
  'Operations Lead', 'Controller'];

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Produces the erratic casing and spacing a legacy backend might return. */
function scramble(name: string, style: number, rnd: () => number): string {
  switch (style % 6) {
    case 0:
      return name.toLowerCase();
    case 1:
      return name.toUpperCase();
    case 2:
      return name.split('').map((c, i) => (i % 2 === 0 ? c.toLowerCase() : c.toUpperCase())).join('');
    case 3:
      return `  ${name.toLowerCase().replace(/ /g, '   ')}  `;
    case 4:
      return name.split('').map((c) => (rnd() > 0.5 ? c.toUpperCase() : c.toLowerCase())).join('');
    default:
      return name
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
  }
}

function buildEmployees(count: number): Employee[] {
  const rnd = mulberry32(2026);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rnd() * list.length)];
  const result: Employee[] = [];
  for (let i = 1; i <= count; i++) {
    const parts = [pick(FIRST_NAMES)];
    if (rnd() < 0.25) parts.push(pick(MIDDLE_NAMES));
    parts.push(pick(LAST_NAMES));
    result.push({
      id: i,
      name: scramble(parts.join(' '), Math.floor(rnd() * 6), rnd),
      department: pick(DEPARTMENTS),
      region: pick(REGIONS),
      role: pick(ROLES),
    });
  }
  return result;
}

@Injectable({ providedIn: 'root' })
export class EmployeeDataService {
  readonly employees = signal<readonly Employee[]>(buildEmployees(500));

  /** Ids are 1-based and contiguous, so lookup is an index read. */
  byId(id: number): Employee | undefined {
    return this.employees()[id - 1];
  }
}
