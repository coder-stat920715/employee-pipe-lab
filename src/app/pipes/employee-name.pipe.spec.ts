import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { EmployeeNamePipe } from './employee-name.pipe';
import { EmployeeRecordNamePipe } from './employee-record-name.pipe';

describe('EmployeeNamePipe (isolated class)', () => {
  const pipe = new EmployeeNamePipe();

  describe('title casing', () => {
    it('title-cases a lowercase name', () => {
      expect(pipe.transform('john doe')).toBe('John Doe');
    });

    it('title-cases an uppercase name', () => {
      expect(pipe.transform('JOHN DOE')).toBe('John Doe');
    });

    it('handles hyphens and apostrophes', () => {
      expect(pipe.transform("mary-jane o'neil")).toBe("Mary-Jane O'Neil");
    });

    it('is idempotent', () => {
      const once = pipe.transform('jOHN dOE');
      expect(pipe.transform(once)).toBe(once);
    });
  });

  describe('spacing and multi-word names', () => {
    it('normalises erratic casing and extra whitespace', () => {
      expect(pipe.transform('  jOHN   mIcHaEl   dOE  ')).toBe('John Michael Doe');
    });

    it('collapses tabs and newlines', () => {
      expect(pipe.transform('john\t\n doe')).toBe('John Doe');
    });

    it('keeps a single word as is', () => {
      expect(pipe.transform('madonna')).toBe('Madonna');
    });
  });

  describe('empty inputs', () => {
    it.each([[null], [undefined], [''], ['   '], ['\t\n']])('returns an empty string for %j', (input) => {
      expect(pipe.transform(input as string | null | undefined)).toBe('');
    });

    it('does not apply a prefix to an empty name', () => {
      expect(pipe.transform('   ', 'FIRST_LAST', 'Mr.')).toBe('');
    });
  });

  describe('LAST_FIRST format', () => {
    it('puts the last word first', () => {
      expect(pipe.transform('john doe', 'LAST_FIRST')).toBe('Doe, John');
    });

    it('keeps middle names with the given names', () => {
      expect(pipe.transform('john michael doe', 'LAST_FIRST')).toBe('Doe, John Michael');
    });

    it('omits the comma for a single word', () => {
      expect(pipe.transform('madonna', 'LAST_FIRST')).toBe('Madonna');
    });
  });

  describe('prefix combinations', () => {
    it('prefixes FIRST_LAST', () => {
      expect(pipe.transform('john doe', 'FIRST_LAST', 'Mr.')).toBe('Mr. John Doe');
    });

    it('prefixes LAST_FIRST', () => {
      expect(pipe.transform('john doe', 'LAST_FIRST', 'Mr.')).toBe('Mr. Doe, John');
    });

    it('trims the prefix', () => {
      expect(pipe.transform('john doe', 'FIRST_LAST', '  Dr.  ')).toBe('Dr. John Doe');
    });

    it('ignores a blank prefix', () => {
      expect(pipe.transform('john doe', 'FIRST_LAST', '   ')).toBe('John Doe');
    });
  });
});

describe('EmployeeRecordNamePipe (isolated class)', () => {
  const pipe = new EmployeeRecordNamePipe();
  const base = { id: 1, name: 'john doe', department: 'Risk', region: 'EMEA', role: 'Analyst' };

  it('formats the name of the record', () => {
    expect(pipe.transform(base)).toBe('John Doe');
    expect(pipe.transform(base, 'LAST_FIRST')).toBe('Doe, John');
  });

  it('returns an empty string for a missing record', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });
});

describe('EmployeeNamePipe (TestBed host component)', () => {
  @Component({
    selector: 'app-test-host',
    imports: [EmployeeNamePipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<span data-testid="out">{{ rawName() | employeeName: 'LAST_FIRST' : 'Dr.' }}</span>`,
  })
  class HostComponent {
    readonly rawName = signal<string | null>('jOHN   dOE');
  }

  it('renders colon-delimited pipe parameters in the DOM', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const out = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="out"]');
    expect(out?.textContent?.trim()).toBe('Dr. Doe, John');
  });

  it('updates the DOM when the signal input changes', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    fixture.componentInstance.rawName.set('  jANE   sMITH ');
    fixture.detectChanges();
    const out = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="out"]');
    expect(out?.textContent?.trim()).toBe('Dr. Smith, Jane');
  });

  it('renders nothing for a null input', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.rawName.set(null);
    fixture.detectChanges();
    const out = (fixture.nativeElement as HTMLElement).querySelector('[data-testid="out"]');
    expect(out?.textContent?.trim()).toBe('');
  });
});
