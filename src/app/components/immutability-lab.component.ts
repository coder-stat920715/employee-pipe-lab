import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Employee } from '../models/employee.model';
import { EmployeeNamePipe } from '../pipes/employee-name.pipe';
import { EmployeeRecordNamePipe } from '../pipes/employee-record-name.pipe';
import { EmployeeDataService } from '../services/employee-data.service';
import { telemetry } from '../services/telemetry';
import { TelemetryDirective } from './telemetry.directive';

@Component({
  selector: 'app-immutability-lab',
  imports: [EmployeeNamePipe, EmployeeRecordNamePipe, TelemetryDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="lab-head">
      <h2>Immutability</h2>
      <p>A pure pipe re-runs when one of its inputs changes. What counts as a change depends on what you pass in.</p>
    </header>

    <section class="panel">
      <div class="btn-row">
        <button type="button" class="btn bad-btn" (click)="mutateInPlace()">Mutate object property in-place</button>
        <button type="button" class="btn ok-btn" (click)="immutableUpdate()">Immutable reference update</button>
        <button type="button" class="btn" (click)="reset()">Reset</button>
      </div>
      <p class="note">Model value right now: <code>{{ selectedEmployee().name }}</code></p>
    </section>

    <div class="grid-2">
      <section class="panel">
        <h3>Pipe receives the whole object</h3>
        <code class="snippet">{{ '{{ selectedEmployee() | employeeRecordName }}' }}</code>
        <output class="result">{{ selectedEmployee() | employeeRecordName }}</output>
        <p class="stat-sub">Pipe executions: <b appTelemetry="pipe.employeeRecordName"></b></p>
        <p class="note">In-place mutation keeps the same reference, so the pipe stays memoized and the view is stale. The immutable update creates a new reference and the pipe re-runs.</p>
      </section>

      <section class="panel">
        <h3>Pipe receives a string</h3>
        <code class="snippet">{{ '{{ selectedEmployee().name | employeeName }}' }}</code>
        <output class="result">{{ selectedEmployee().name | employeeName }}</output>
        <p class="stat-sub">Pipe executions: <b appTelemetry="pipe.employeeName"></b></p>
        <p class="note">Strings are compared by value. The binding expression is re-evaluated after the click, sees a different string and re-runs the pipe, so this view updates even after an in-place mutation. Keep object inputs immutable and prefer passing primitives.</p>
      </section>
    </div>
  `,
})
export class ImmutabilityLabComponent {
  private readonly data = inject(EmployeeDataService);

  protected readonly selectedEmployee = signal<Employee>(this.seed());

  constructor() {
    telemetry.reset('pipe.employeeRecordName', 'pipe.employeeName');
  }

  private seed(): Employee {
    return { ...this.data.byId(1)!, name: 'john doe' };
  }

  protected mutateInPlace(): void {
    this.selectedEmployee().name = 'jane smith'; // same reference, signal is not notified
  }

  protected immutableUpdate(): void {
    this.selectedEmployee.update((e) => ({ ...e, name: 'jane smith' }));
  }

  protected reset(): void {
    this.selectedEmployee.set(this.seed());
    telemetry.reset('pipe.employeeRecordName', 'pipe.employeeName');
  }
}
