import { Injectable, computed, signal } from '@angular/core';
import { NetworkEntry } from '../models/employee.model';

@Injectable({ providedIn: 'root' })
export class NetworkMonitorService {
  private seq = 0;
  private readonly seen = new Map<string, number>();
  private readonly _entries = signal<readonly NetworkEntry[]>([]);

  readonly entries = this._entries.asReadonly();
  readonly recent = computed(() => this._entries().slice(-60).reverse());
  readonly summary = computed(() => {
    const all = this._entries();
    const by = (source: string) => all.filter((e) => e.source === source);
    const anti = by('pipe-anti-pattern');
    const res = by('httpResource');
    return {
      total: all.length,
      antiCalls: anti.length,
      antiDuplicates: anti.filter((e) => e.duplicate).length,
      resourceCalls: res.length,
      resourceDuplicates: res.filter((e) => e.duplicate).length,
    };
  });

  record(source: string, url: string): void {
    const key = `${source}|${url}`;
    const previous = this.seen.get(key) ?? 0;
    this.seen.set(key, previous + 1);
    const entry: NetworkEntry = { seq: ++this.seq, at: Date.now(), source, url, duplicate: previous > 0 };
    // Deferred: requests can start inside template execution or a resource effect, where signal writes are unsafe.
    queueMicrotask(() => this._entries.update((list) => [...list, entry]));
  }

  clear(): void {
    this.seen.clear();
    this._entries.set([]);
  }
}
