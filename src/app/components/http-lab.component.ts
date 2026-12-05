import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, httpResource, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { DepartmentBadge, Employee } from '../models/employee.model';
import { EmployeeNamePipe } from '../pipes/employee-name.pipe';
import { DepartmentBadgeAntiPipe } from '../pipes/anti-pattern-badge.pipe';
import { EmployeeDataService } from '../services/employee-data.service';
import { NetworkMonitorService } from '../services/network-monitor.service';

@Component({
  selector: 'app-http-lab',
  imports: [EmployeeNamePipe, DepartmentBadgeAntiPipe, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="lab-head">
      <h2>API calls in pipes</h2>
      <p>Fetching inside a pipe versus fetching with <code>httpResource()</code> and passing the result to a synchronous pipe.</p>
    </header>

    @let sum = monitor.summary();
    <section class="panel">
      <h3>Network monitor</h3>
      <div class="stats">
        <div class="stat bad">
          <span class="stat-label">Pipe requests</span>
          <b class="stat-value">{{ sum.antiCalls }}</b>
          <span class="stat-sub">{{ sum.antiDuplicates }} duplicates</span>
        </div>
        <div class="stat ok">
          <span class="stat-label">httpResource requests</span>
          <b class="stat-value">{{ sum.resourceCalls }}</b>
          <span class="stat-sub">{{ sum.resourceDuplicates }} duplicates</span>
        </div>
        <div class="stat">
          <span class="stat-label">Total requests</span>
          <b class="stat-value">{{ sum.total }}</b>
          <span class="stat-sub">GET /api/employees/:id/department-badge</span>
        </div>
      </div>
      <div class="btn-row"><button type="button" class="btn" (click)="monitor.clear()">Clear log</button></div>
      <div class="scroll short">
        <table class="data">
          <thead><tr><th>#</th><th>Time</th><th>Source</th><th>URL</th><th>Status</th></tr></thead>
          <tbody>
            @for (e of monitor.recent(); track e.seq) {
              <tr>
                <td>{{ e.seq }}</td>
                <td>{{ e.at | date: 'HH:mm:ss.SSS' }}</td>
                <td>{{ e.source }}</td>
                <td><code>{{ e.url }}</code></td>
                <td>@if (e.duplicate) { <span class="tag bad">Duplicate</span> } @else { <span class="tag ok">First</span> }</td>
              </tr>
            } @empty {
              <tr><td colspan="5" class="muted">No requests yet. Enable the anti-pattern or change the employee id below.</td></tr>
            }
          </tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <h3>Anti-pattern: pipe injects HttpClient</h3>
      <label class="check">
        <input type="checkbox" [checked]="antiEnabled()" (change)="onToggle($event)" />
        <span>Enable the anti-pattern pipe on 10 rows</span>
      </label>
      <div class="btn-row">
        <button type="button" class="btn bad-btn" [disabled]="!antiEnabled()" (click)="recreateReferences()">Re-create references (same data, new objects)</button>
      </div>
      @if (antiEnabled()) {
        <div class="scroll short">
          <table class="data">
            <thead><tr><th>ID</th><th>Name</th><th>Badge from pipe</th></tr></thead>
            <tbody>
              @for (emp of antiRows(); track emp.id) {
                <tr>
                  <td>{{ emp.id }}</td>
                  <td>{{ emp.name | employeeName }}</td>
                  <td>{{ emp | departmentBadgeAnti }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <p class="note">The pipe has to be impure to publish an async result, it hides a subscription, and each new reference for the same id sends the same request again.</p>
      }
    </section>

    <section class="panel">
      <h3>Recommended: httpResource() feeding a synchronous pipe</h3>
      <div class="grid-2">
        <label class="field">
          <span>Employee id (1 to 500, try 999 for an error)</span>
          <input type="number" min="0" [value]="selectedId()" (input)="onId($event)" />
        </label>
        <div class="field">
          <span>Resource state: <b>{{ badge.status() }}</b></span>
          <div class="btn-row"><button type="button" class="btn" (click)="badge.reload()">Reload</button></div>
        </div>
      </div>

      @let emp = selectedEmployee();
      @let b = badge.value();
      @if (badge.isLoading()) {
        <p class="note">Loading department badge…</p>
      } @else if (errorMessage(); as message) {
        <p class="note bad-note">Request failed: {{ message }}</p>
      } @else if (emp && b) {
        <dl class="kv">
          <dt>Name</dt><dd>{{ emp.name | employeeName: 'LAST_FIRST' }}</dd>
          <dt>Department badge</dt><dd>{{ b.label }}</dd>
          <dt>Cost center</dt><dd>{{ b.costCenter }}</dd>
        </dl>
      }
      <p class="note">The request is declared once from a signal. Changing the id cancels the in-flight call, repeated reads never re-fetch, and loading and error states are explicit signals.</p>
    </section>
  `,
})
export class HttpLabComponent {
  private readonly data = inject(EmployeeDataService);
  protected readonly monitor = inject(NetworkMonitorService);

  protected readonly antiEnabled = signal(false);
  protected readonly antiRows = signal<readonly Employee[]>(
    this.data.employees().slice(0, 10).map((e) => ({ ...e })),
  );

  protected readonly selectedId = signal(1);
  protected readonly selectedEmployee = computed(() => this.data.byId(this.selectedId()));

  protected readonly badge = httpResource<DepartmentBadge>(() => ({
    url: `/api/employees/${this.selectedId()}/department-badge`,
    headers: { 'x-lab-source': 'httpResource' },
  }));

  protected readonly errorMessage = computed(() => {
    const err = this.badge.error();
    if (!err) return '';
    if (err instanceof HttpErrorResponse) return err.error?.message ?? err.message;
    return String(err);
  });

  protected onToggle(e: Event): void {
    this.antiEnabled.set((e.target as HTMLInputElement).checked);
  }

  protected recreateReferences(): void {
    this.antiRows.update((rows) => rows.map((r) => ({ ...r })));
  }

  protected onId(e: Event): void {
    const n = Number((e.target as HTMLInputElement).value);
    this.selectedId.set(Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : 1);
  }
}
