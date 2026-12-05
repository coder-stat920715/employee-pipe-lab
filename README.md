# Employee Name & Pipe Architecture Lab (Angular 21)

## Scaffold
```bash
npm install -g @angular/cli@21
ng new employee-pipe-lab --style=css --routing=false --ssr=false
cd employee-pipe-lab
```
Zoneless change detection and Vitest are the defaults in Angular 21. Copy this archive's `src/` over the generated `src/`
and delete the generated `src/app/app.spec.ts` (it targets the stock `App`).

```bash
ng serve   # run the lab
ng test    # Vitest
```

## Layout
```
src/
  index.html  main.ts  styles.css
  app/
    app.ts  app.html  app.css  app.config.ts
    models/      employee.model.ts
    pipes/       employee-name.pipe.ts  employee-name.pipe.spec.ts
                 employee-record-name.pipe.ts  employee-filter.pipes.ts  anti-pattern-badge.pipe.ts
    services/    employee-data.service.ts  telemetry.ts
                 network-monitor.service.ts  mock-api.interceptor.ts
    components/  name-lab  compare-lab  filter-lab  immutability-lab  http-lab  telemetry.directive
```
