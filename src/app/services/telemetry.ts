/**
 * Non-reactive execution telemetry.
 *
 * Counters are plain numbers on purpose: a signal-based counter incremented inside a pipe or a template
 * method would itself schedule change detection (or throw NG0100/NG0600). The TelemetryDirective writes
 * these values straight into the DOM after each render instead.
 */
class Telemetry {
  private readonly values = new Map<string, number>();
  private readonly baselines = new Map<string, number>();

  inc(key: string, by = 1): void {
    this.values.set(key, (this.values.get(key) ?? 0) + by);
  }

  set(key: string, value: number): void {
    this.values.set(key, value);
  }

  raw(key: string): number {
    return this.values.get(key) ?? 0;
  }

  /** Value since the last reset. */
  value(key: string): number {
    return this.raw(key) - (this.baselines.get(key) ?? 0);
  }

  reset(...keys: string[]): void {
    for (const key of keys) {
      this.baselines.set(key, this.raw(key));
    }
  }

  format(key: string): string {
    const v = this.value(key);
    if (key.endsWith('.ms')) return `${v.toFixed(2)} ms`;
    if (key.endsWith('.delta')) return `${v >= 0 ? '+' : ''}${Math.round(v)}`;
    return String(Math.round(v));
  }
}

export const telemetry = new Telemetry();
