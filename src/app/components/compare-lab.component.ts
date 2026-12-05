import {
  ChangeDetectionStrategy, Component, Injector, afterNextRender, computed, inject, isDevMode, signal,
} from '@angular/core';
import { EmployeeNamePipe, formatEmployeeName } from '../pipes/employee-name.pipe';
import { EmployeeDataService } from '../services/employee-data.service';
import { telemetry } from '../services/telemetry';
import { TelemetryDirective } from './telemetry.directive';

@Component({
  selector: 'app-compare-lab',
  imports: [EmployeeNamePipe, TelemetryDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="lab-head">
      <h2>Pure pipe vs component method</h2>
      <p>Both columns format the same 100 names. Trigger an unrelated event and compare how often each one runs.</p>
    </header>

    <section class="panel">
      <div class="stats">
        <div class="stat ok">
          <span class="stat-label">Pure pipe executions</span>
          <b class="stat-value" appTelemetry="pipe.employeeName"></b>
          <span class="stat-sub">Last event: <b appTelemetry="compare.pipe.delta"></b></span>
        </div>
        <div class="stat bad">
          <span class="stat-label">Component method executions</span>
          <b class="stat-value" appTelemetry="compare.method"></b>
          <span class="stat-sub">Last event: <b appTelemetry="compare.method.delta"></b></span>
        </div>
        <div class="stat">
          <span class="stat-label">Unrelated events fired</span>
          <b class="stat-value">{{ unrelatedClicks() }}</b>
          <span class="stat-sub">Not used by either column</span>
        </div>
      </div>
      <div class="btn-row">
        <button type="button" class="btn primary" (click)="triggerUnrelated()">Trigger unrelated UI event</button>
        <button type="button" class="btn" (click)="reset()">Reset counters</button>
      </div>
      @if (dev) {
        <p class="note">Development builds run a second verification pass after each change detection, so the method count rises by twice the row count per event. A production build shows exactly one call per row.</p>
      }
    </section>

    <section class="panel">
      <div class="scroll tall">
        <table class="data">
          <thead><tr><th>ID</th><th>Pure pipe</th><th>Component method</th></tr></thead>
          <tbody>
            @for (emp of rows(); track emp.id) {
              <tr>
                <td>{{ emp.id }}</td>
                <td>{{ emp.name | employeeName }}</td>
                <td>{{ formatNameUtility(emp.name) }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class CompareLabComponent {
  private readonly data = inject(EmployeeDataService);
  private readonly injector = inject(Injector);

  protected readonly rows = computed(() => this.data.employees().slice(0, 100));
  protected readonly unrelatedClicks = signal(0);
  protected readonly dev = isDevMode();

  constructor() {
    telemetry.reset('pipe.employeeName', 'compare.method');
    telemetry.set('compare.pipe.delta', 0);
    telemetry.set('compare.method.delta', 0);
  }

  /** Called from the template on every change detection pass: this is the problem being demonstrated. */
  protected formatNameUtility(name: string): string {
    telemetry.inc('compare.method');
    return formatEmployeeName(name);
  }

  protected triggerUnrelated(): void {
    const pipe0 = telemetry.raw('pipe.employeeName');
    const method0 = telemetry.raw('compare.method');
    this.unrelatedClicks.update((n) => n + 1);
    afterNextRender(
      {
        earlyRead: () => {
          telemetry.set('compare.pipe.delta', telemetry.raw('pipe.employeeName') - pipe0);
          telemetry.set('compare.method.delta', telemetry.raw('compare.method') - method0);
        },
      },
      { injector: this.injector },
    );
  }

  protected reset(): void {
    telemetry.reset('pipe.employeeName', 'compare.method');
    telemetry.set('compare.pipe.delta', 0);
    telemetry.set('compare.method.delta', 0);
    this.unrelatedClicks.set(0);
  }
}
