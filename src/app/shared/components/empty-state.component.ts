import { Component, input } from '@angular/core';

/** Friendly "nothing here" block. Put an action button inside it if needed. */
@Component({
  selector: 'app-empty-state',
  template: `
    <div class="text-center text-muted py-5">
      <div class="display-5 mb-2" aria-hidden="true">{{ icon() }}</div>
      <h2 class="h5 text-body">{{ title() }}</h2>
      @if (message()) {
        <p class="mb-3">{{ message() }}</p>
      }
      <ng-content />
    </div>
  `,
})
export class EmptyStateComponent {
  readonly title = input('Nothing here yet');
  readonly message = input('');
  readonly icon = input('📭');
}
