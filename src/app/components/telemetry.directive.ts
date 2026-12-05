import { Directive, ElementRef, afterEveryRender, inject, input } from '@angular/core';
import { telemetry } from '../services/telemetry';

/**
 * Writes a telemetry value into the host element after every render.
 * Writing textContent directly (instead of binding) avoids ExpressionChanged errors and
 * feedback loops: the counters change *during* change detection, so they can't be template bindings.
 */
@Directive({ selector: '[appTelemetry]' })
export class TelemetryDirective {
  readonly appTelemetry = input.required<string>();

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterEveryRender({
      read: () => {
        const text = telemetry.format(this.appTelemetry());
        if (el.textContent !== text) el.textContent = text;
      },
    });
  }
}
