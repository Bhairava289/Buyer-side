import { Pipe, PipeTransform } from '@angular/core';

/** {{ product.description | truncate:70 }}  ->  first 70 characters + "..." */
@Pipe({ name: 'truncate' })
export class TruncatePipe implements PipeTransform {
  transform(value: string | null | undefined, limit = 60): string {
    if (!value) return '';
    return value.length > limit ? value.slice(0, limit).trimEnd() + '...' : value;
  }
}
