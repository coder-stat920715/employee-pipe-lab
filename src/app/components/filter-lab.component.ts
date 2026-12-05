import {
  ChangeDetectionStrategy, Component, Injector, afterNextRender, computed, inject, signal,
} from '@angular/core';
import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { EmployeeNamePipe } from '../pipes/employee-name.pipe';
import {
  ImpureEmployeeFilterPipe, PureEmployeeFilterPipe, filterEmployees,
} from '../pipes/employee-filter.pipes';
import { EmployeeDataService } from '../services/employee-data.service';
import { telemetry } from '../services/telemetry';
import { TelemetryDirective } from './telemetry.directive';

type Mode = 'pure' | 'impure' | 'computed';
interface StressResult { avg: number; dropped: number; frames: number }

const KEYS = [
  'filter.pure.runs', 'filter.pure.ms', 'filter.impure.runs', 'filter.impure.ms',
  'filter.computed.runs', 'filter.computed.ms',
];
const RENDER_KEYS = ['render.pure.ms', 'render.impure.ms', 'render.computed.ms'];
const nextFrame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));

@Component({
  selector: 'app-filter-lab',
  imports: [
    EmployeeNamePipe, PureEmployeeFilterPipe, ImpureEmployeeFilterPipe,
    TelemetryDirective, NgTemplateOutlet, DecimalPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="lab-head">
      <h2>Pure vs impure filters</h2>
      <p>The same 500-row filter three ways. Type in the search box or fire unrelated updates, then read the ledger.</p>
    </header>

    <section class="panel">
      <div class="grid-2">
        <label class="field">
          <span>Search employees</span>
          <input type="text" [value]="query()" (input)="onQuery($event)" placeholder="Name, role, department, region, id" autocomplete="off" />
        </label>
        <div class="field">
          <span>Approach rendered below</span>
          <div class="segmented" role="radiogroup" aria-label="Filter approach">
            <button type="button" role="radio" [attr.aria-checked]="mode() === 'pure'" [class.active]="mode() === 'pure'" (click)="setMode('pure')">Pure pipe</button>
            <button type="button" role="radio" [attr.aria-checked]="mode() === 'impure'" [class.active]="mode() === 'impure'" (click)="setMode('impure')">Impure pipe</button>
            <button type="button" role="radio" [attr.aria-checked]="mode() === 'computed'" [class.active]="mode() === 'computed'" (click)="setMode('computed')">computed()</button>
          </div>
        </div>
      </div>
      <div class="btn-row">
        <button type="button" class="btn primary" (click)="triggerUnrelated()">Trigger unrelated update ({{ unrelated() }})</button>
        <button type="button" class="btn" [disabled]="running()" (click)="runStress()">
          {{ running() ? 'Measuring 30 frames…' : 'Stress: 30 unrelated updates' }}
        </button>
        <button type="button" class="btn" (click)="reset()">Reset ledger</button>
      </div>
    </section>

    @let s = stress();
    <section class="panel">
      <h3>Ledger</h3>
      <div class="scroll">
        <table class="data ledger">
          <thead>
            <tr>
              <th>Approach</th><th>Filter runs</th><th>Filter time, total</th>
              <th>Last render pass</th><th>Stress: avg frame</th>
            </tr>
          </thead>
          <tbody>
            <tr [class.active]="mode() === 'pure'">
              <th scope="row">Pure pipe</th>
              <td><b appTelemetry="filter.pure.runs"></b></td>
              <td><span appTelemetry="filter.pure.ms"></span></td>
              <td><span appTelemetry="render.pure.ms"></span></td>
              <td>@if (s.pure; as r) { {{ r.avg | number: '1.1-1' }} ms, {{ r.dropped }} dropped } @else { Not run }</td>
            </tr>
            <tr [class.active]="mode() === 'impure'">
              <th scope="row">Impure pipe</th>
              <td><b appTelemetry="filter.impure.runs"></b></td>
              <td><span appTelemetry="filter.impure.ms"></span></td>
              <td><span appTelemetry="render.impure.ms"></span></td>
              <td>@if (s.impure; as r) { {{ r.avg | number: '1.1-1' }} ms, {{ r.dropped }} dropped } @else { Not run }</td>
            </tr>
            <tr [class.active]="mode() === 'computed'">
              <th scope="row">computed() signal</th>
              <td><b appTelemetry="filter.computed.runs"></b></td>
              <td><span appTelemetry="filter.computed.ms"></span></td>
              <td><span appTelemetry="render.computed.ms"></span></td>
              <td>@if (s.computed; as r) { {{ r.avg | number: '1.1-1' }} ms, {{ r.dropped }} dropped } @else { Not run }</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="note">Render pass time covers change detection and template execution up to the first render hook, measured with <code>performance.now()</code>. A dropped frame is any frame longer than 20 ms. Development builds double the pipe and method counts because of the verification pass.</p>
    </section>

    <section class="panel">
      @switch (mode()) {
        @case ('pure') {
          @let rows = employees() | pureEmployeeFilter: query();
          <p class="muted">{{ rows.length }} of {{ employees().length }} employees match</p>
          <ng-container *ngTemplateOutlet="grid; context: { $implicit: rows }" />
        }
        @case ('impure') {
          @let rows = employees() | impureEmployeeFilter: query();
          <p class="muted">{{ rows.length }} of {{ employees().length }} employees match</p>
          <ng-container *ngTemplateOutlet="grid; context: { $implicit: rows }" />
        }
        @case ('computed') {
          @let rows = computedResults();
          <p class="muted">{{ rows.length }} of {{ employees().length }} employees match</p>
          <ng-container *ngTemplateOutlet="grid; context: { $implicit: rows }" />
        }
      }
    </section>

    <ng-template #grid let-rows>
      <div class="scroll tall">
        <table class="data">
          <thead><tr><th>ID</th><th>Name</th><th>Department</th><th>Region</th><th>Role</th></tr></thead>
          <tbody>
            @for (e of rows; track e.id) {
              <tr>
                <td>{{ e.id }}</td>
                <td>{{ e.name | employeeName }}</td>
                <td>{{ e.department }}</td>
                <td>{{ e.region }}</td>
                <td>{{ e.role }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </ng-template>
  `,
})
export class FilterLabComponent {
  private readonly data = inject(EmployeeDataService);
  private readonly injector = inject(Injector);

  protected readonly employees = this.data.employees;
  protected readonly query = signal('an');
  protected readonly mode = signal<Mode>('pure');
  protected readonly unrelated = signal(0);
  protected readonly running = signal(false);
  protected readonly stress = signal<Partial<Record<Mode, StressResult>>>({});

  /** Recommended: recomputes only when employees() or query() change. */
  protected readonly computedResults = computed(() => {
    const t0 = performance.now();
    const out = filterEmployees(this.employees(), this.query());
    telemetry.inc('filter.computed.runs');
    telemetry.inc('filter.computed.ms', performance.now() - t0);
    return out;
  });

  constructor() {
    telemetry.reset(...KEYS);
    RENDER_KEYS.forEach((k) => telemetry.set(k, 0));
  }

  private measureNextRender(): void {
    const t0 = performance.now();
    const key = `render.${this.mode()}.ms`;
    afterNextRender({ earlyRead: () => telemetry.set(key, performance.now() - t0) }, { injector: this.injector });
  }

  protected onQuery(e: Event): void {
    this.query.set((e.target as HTMLInputElement).value);
    this.measureNextRender();
  }

  protected setMode(mode: Mode): void {
    this.mode.set(mode);
    this.measureNextRender();
  }

  protected triggerUnrelated(): void {
    this.unrelated.update((n) => n + 1);
    this.measureNextRender();
  }

  protected async runStress(): Promise<void> {
    if (this.running()) return;
    this.running.set(true);
    const mode = this.mode();
    const frames = 30;
    let total = 0;
    let dropped = 0;
    let last = await nextFrame();
    for (let i = 0; i < frames; i++) {
      this.unrelated.update((n) => n + 1);
      const now = await nextFrame();
      const dt = now - last;
      last = now;
      total += dt;
      if (dt > 20) dropped++;
    }
    this.stress.update((s) => ({ ...s, [mode]: { avg: total / frames, dropped, frames } }));
    this.running.set(false);
  }

  protected reset(): void {
    telemetry.reset(...KEYS);
    RENDER_KEYS.forEach((k) => telemetry.set(k, 0));
    this.stress.set({});
    this.unrelated.set(0);
  }
}
