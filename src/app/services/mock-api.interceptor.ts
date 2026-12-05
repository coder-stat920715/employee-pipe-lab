import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { map, switchMap, throwError, timer } from 'rxjs';
import { DepartmentBadge } from '../models/employee.model';
import { EmployeeDataService } from './employee-data.service';
import { NetworkMonitorService } from './network-monitor.service';

const BADGE_URL = /^\/api\/employees\/(\d+)\/department-badge$/;

/** Mock backend for GET /api/employees/:id/department-badge. Nothing leaves the browser. */
export const mockApiInterceptor: HttpInterceptorFn = (req, next) => {
  const match = BADGE_URL.exec(req.url);
  if (!match) return next(req);

  const id = Number(match[1]);
  const data = inject(EmployeeDataService);
  const monitor = inject(NetworkMonitorService);
  monitor.record(req.headers.get('x-lab-source') ?? 'unknown', req.url);

  const latency = 250 + Math.round(Math.random() * 250);
  const employee = data.byId(id);

  if (!employee) {
    return timer(latency).pipe(
      switchMap(() =>
        throwError(
          () =>
            new HttpErrorResponse({
              status: 404,
              statusText: 'Not Found',
              url: req.url,
              error: { message: `No employee with id ${id}` },
            }),
        ),
      ),
    );
  }

  const body: DepartmentBadge = {
    employeeId: id,
    department: employee.department,
    label: `${employee.department} / ${employee.region}`,
    costCenter: `CC-${employee.department.slice(0, 3).toUpperCase()}-${String(id).padStart(4, '0')}`,
  };
  return timer(latency).pipe(map(() => new HttpResponse({ status: 200, url: req.url, body })));
};
