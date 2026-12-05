import { Pipe, PipeTransform } from '@angular/core';
import { Employee, NameFormat } from '../models/employee.model';
import { formatEmployeeName } from './employee-name.pipe';
import { telemetry } from '../services/telemetry';

/**
 * Pure pipe whose input is the whole Employee object. A pure pipe re-runs only when an input
 * reference/value changes, so mutating employee.name in place is invisible to it.
 */
@Pipe({ name: 'employeeRecordName', pure: true })
export class EmployeeRecordNamePipe implements PipeTransform {
  transform(employee: Employee | null | undefined, format: NameFormat = 'FIRST_LAST'): string {
    telemetry.inc('pipe.employeeRecordName');
    return formatEmployeeName(employee?.name, format);
  }
}
