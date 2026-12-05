import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, OnDestroy, Pipe, PipeTransform, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { DepartmentBadge, Employee } from '../models/employee.model';

/**
 * ANTI-PATTERN: a pipe that performs I/O.
 *  - It must be impure (pure:false) to publish an async result, so it is called on every change detection pass.
 *  - It owns hidden state and a subscription, which makes it hard to test and reason about.
 *  - Every new object reference, even for the same employee id, triggers another request.
 */
@Pipe({ name: 'departmentBadgeAnti', pure: false })
export class DepartmentBadgeAntiPipe implements PipeTransform, OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);
  private lastRef: Employee | null = null;
  private label = 'loading…';
  private sub?: Subscription;
  private destroyed = false;

  transform(employee: Employee): string {
    if (employee !== this.lastRef) {
      this.lastRef = employee;
      this.label = 'loading…';
      this.sub?.unsubscribe();
      // Deferred so the HTTP side effect never runs during template execution.
      queueMicrotask(() => {
        if (this.destroyed) return;
        this.sub = this.http
          .get<DepartmentBadge>(`/api/employees/${employee.id}/department-badge`, {
            headers: { 'x-lab-source': 'pipe-anti-pattern' },
          })
          .subscribe({
            next: (badge) => {
              this.label = badge.label;
              this.cdr.markForCheck();
            },
            error: () => {
              this.label = 'error';
              this.cdr.markForCheck();
            },
          });
      });
    }
    return this.label;
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.sub?.unsubscribe();
  }
}
