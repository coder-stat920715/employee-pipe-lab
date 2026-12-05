import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NameLabComponent } from './components/name-lab.component';
import { CompareLabComponent } from './components/compare-lab.component';
import { FilterLabComponent } from './components/filter-lab.component';
import { ImmutabilityLabComponent } from './components/immutability-lab.component';
import { HttpLabComponent } from './components/http-lab.component';

type LabId = 'name' | 'compare' | 'filter' | 'immutability' | 'http';

@Component({
  selector: 'app-root',
  imports: [NameLabComponent, CompareLabComponent, FilterLabComponent, ImmutabilityLabComponent, HttpLabComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly active = signal<LabId>('name');

  protected readonly labs: { id: LabId; title: string; topic: string }[] = [
    { id: 'name', title: 'Name formatting', topic: 'Scenario and multiple parameters' },
    { id: 'compare', title: 'Pipe vs method', topic: 'Memoization against re-execution' },
    { id: 'filter', title: 'Pure vs impure filters', topic: 'Benchmark with 500 rows' },
    { id: 'immutability', title: 'Immutability', topic: 'Why references matter' },
    { id: 'http', title: 'API calls in pipes', topic: 'Anti-pattern and httpResource()' },
  ];
}
