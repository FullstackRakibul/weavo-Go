import { Pipe, PipeTransform } from '@angular/core';
import {
  formatBytes,
  formatDhakaDate,
  formatDhakaDateTime,
  formatExactBytes,
  formatRelative,
} from '../utils/format';

/** `{{ size | fileSize }}` → "156 KB" */
@Pipe({ name: 'fileSize', standalone: true })
export class FileSizePipe implements PipeTransform {
  transform(bytes: number | null | undefined): string {
    return formatBytes(bytes);
  }
}

/** `{{ size | exactBytes }}` → "160,233 bytes" */
@Pipe({ name: 'exactBytes', standalone: true })
export class ExactBytesPipe implements PipeTransform {
  transform(bytes: number | null | undefined): string {
    return formatExactBytes(bytes);
  }
}

/** `{{ iso | relativeDate }}` → "5 min ago" (pure: refreshes when the value changes). */
@Pipe({ name: 'relativeDate', standalone: true })
export class RelativeDatePipe implements PipeTransform {
  transform(iso: string | null | undefined): string {
    return formatRelative(iso);
  }
}

/** `{{ iso | dhakaDate }}` / `{{ iso | dhakaDate: 'datetime' }}` */
@Pipe({ name: 'dhakaDate', standalone: true })
export class DhakaDatePipe implements PipeTransform {
  transform(iso: string | null | undefined, mode: 'date' | 'datetime' = 'date'): string {
    return mode === 'datetime' ? formatDhakaDateTime(iso) : formatDhakaDate(iso);
  }
}
