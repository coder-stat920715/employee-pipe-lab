import { Pipe, PipeTransform } from '@angular/core';
import { Employee } from '../models/employee.model';
import { formatEmployeeName } from './employee-name.pipe';
import { telemetry } from '../services/telemetry';

/** Deliberately does real work per row (two name normalisations) so the cost is measurable at 500 rows. */
export function filterEmployees(list: readonly Employee[], query: string): readonly Employee[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((e) => {
    const firstLast = formatEmployeeName(e.name, 'FIRST_LAST').toLowerCase();
    const lastFirst = formatEmployeeName(e.name, 'LAST_FIRST').toLowerCase();
    return (
      firstLast.includes(q) ||
      lastFirst.includes(q) ||
      e.department.toLowerCase().includes(q) ||
      e.role.toLowerCase().includes(q) ||
      e.region.toLowerCase().includes(q) ||
      String(e.id).includes(q)
    );
  });
}

@Pipe({ name: 'pureEmployeeFilter', pure: true })
export class PureEmployeeFilterPipe implements PipeTransform {
  transform(list: readonly Employee[], query: string): readonly Employee[] {
    const t0 = performance.now();
    const out = filterEmployees(list, query);
    telemetry.inc('filter.pure.runs');
    telemetry.inc('filter.pure.ms', performance.now() - t0);
    return out;
  }
}

@Pipe({ name: 'impureEmployeeFilter', pure: false })
export class ImpureEmployeeFilterPipe implements PipeTransform {
  transform(list: readonly Employee[], query: string): readonly Employee[] {
    const t0 = performance.now();
    const out = filterEmployees(list, query);
    telemetry.inc('filter.impure.runs');
    telemetry.inc('filter.impure.ms', performance.now() - t0);
    return out;
  }
}
