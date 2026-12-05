import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { NameFormat } from '../models/employee.model';
import { EmployeeNamePipe } from '../pipes/employee-name.pipe';

@Component({
  selector: 'app-name-lab',
  imports: [EmployeeNamePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="lab-head">
      <h2>Name formatting</h2>
      <p>One pure pipe with two parameters: <code>employeeName:format:prefix</code>. Edit the raw string and watch the output.</p>
    </header>

    <section class="panel">
      <div class="grid-2">
        <label class="field">
          <span>Raw backend string</span>
          <input type="text" [value]="rawInput() ?? ''" (input)="onRaw($event)" autocomplete="off" />
        </label>
        <label class="field">
          <span>Prefix</span>
          <input type="text" [value]="selectedPrefix()" (input)="onPrefix($event)" placeholder="Mr., Dr., Ms." autocomplete="off" />
        </label>
        <label class="field">
          <span>Format</span>
          <select [value]="selectedFormat()" (change)="onFormat($event)">
            <option value="FIRST_LAST">FIRST_LAST</option>
            <option value="LAST_FIRST">LAST_FIRST</option>
          </select>
        </label>
        <div class="field">
          <span>Edge-case inputs</span>
          <div class="btn-row">
            <button type="button" class="btn" (click)="rawInput.set(null)">null</button>
            <button type="button" class="btn" (click)="rawInput.set(undefined)">undefined</button>
            <button type="button" class="btn" (click)="rawInput.set('     ')">whitespace</button>
            <button type="button" class="btn" (click)="rawInput.set('  jOHN   mIcHaEl   dOE  ')">messy</button>
          </div>
        </div>
      </div>

      @let result = rawInput() | employeeName: selectedFormat() : selectedPrefix();
      <div class="result-block">
        <div class="result-in">Input <code>{{ rawLabel() }}</code></div>
        <output class="result"><span class="quote">"</span>{{ result }}<span class="quote">"</span></output>
        <div class="result-in">Template: <code>{{ '{{ value | employeeName:' + selectedFormat() + ':prefix }}' }}</code></div>
      </div>
    </section>

    <section class="panel">
      <h3>Reference cases</h3>
      <div class="scroll">
        <table class="data">
          <thead><tr><th>Input</th><th>FIRST_LAST</th><th>LAST_FIRST</th><th>FIRST_LAST with "Mr."</th></tr></thead>
          <tbody>
            @for (s of samples; track s.label) {
              <tr>
                <td><code>{{ s.label }}</code></td>
                <td>{{ s.value | employeeName }}</td>
                <td>{{ s.value | employeeName: 'LAST_FIRST' }}</td>
                <td>{{ s.value | employeeName: 'FIRST_LAST' : 'Mr.' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class NameLabComponent {
  protected readonly rawInput = signal<string | null | undefined>('  jOHN   mIcHaEl   dOE  ');
  protected readonly selectedFormat = signal<NameFormat>('FIRST_LAST');
  protected readonly selectedPrefix = signal('');

  protected readonly rawLabel = computed(() => {
    const v = this.rawInput();
    return v === null ? 'null' : v === undefined ? 'undefined' : JSON.stringify(v);
  });

  protected readonly samples: { label: string; value: string | null | undefined }[] = [
    { label: '"john doe"', value: 'john doe' },
    { label: '"  jOHN   mIcHaEl   dOE  "', value: '  jOHN   mIcHaEl   dOE  ' },
    { label: '"MARY-JANE o\'NEIL"', value: "MARY-JANE o'NEIL" },
    { label: '"madonna"', value: 'madonna' },
    { label: '"   "', value: '   ' },
    { label: 'null', value: null },
    { label: 'undefined', value: undefined },
  ];

  protected onRaw(e: Event): void {
    this.rawInput.set((e.target as HTMLInputElement).value);
  }
  protected onPrefix(e: Event): void {
    this.selectedPrefix.set((e.target as HTMLInputElement).value);
  }
  protected onFormat(e: Event): void {
    this.selectedFormat.set((e.target as HTMLSelectElement).value as NameFormat);
  }
}
