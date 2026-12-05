import { Pipe, PipeTransform } from '@angular/core';
import { NameFormat } from '../models/employee.model';
import { telemetry } from '../services/telemetry';

function titleCaseWord(word: string): string {
  // Capitalises the first letter of the word and after hyphens/apostrophes: "mary-jane" -> "Mary-Jane", "o'neil" -> "O'Neil".
  return word.toLowerCase().replace(/(^|[-'’])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
}

/** Framework-free formatting logic, shared by the pipe, the component-method demo and the filter pipes. */
export function formatEmployeeName(
  value: string | null | undefined,
  format: NameFormat = 'FIRST_LAST',
  prefix?: string,
): string {
  if (value == null) return '';
  const words = value.trim().split(/\s+/).filter(Boolean).map(titleCaseWord);
  if (words.length === 0) return '';

  const body =
    format === 'LAST_FIRST' && words.length > 1
      ? `${words[words.length - 1]}, ${words.slice(0, -1).join(' ')}`
      : words.join(' ');

  const cleanPrefix = prefix?.trim();
  return cleanPrefix ? `${cleanPrefix} ${body}` : body;
}

@Pipe({ name: 'employeeName', pure: true }) // standalone by default in Angular 21
export class EmployeeNamePipe implements PipeTransform {
  transform(value: string | null | undefined, format: NameFormat = 'FIRST_LAST', prefix?: string): string {
    telemetry.inc('pipe.employeeName');
    return formatEmployeeName(value, format, prefix);
  }
}
