import { Component, input, output } from '@angular/core';

/** Shown when loading a page's data fails. Has a Try again button. */
@Component({
  selector: 'app-error-state',
  template: `
    <div class="alert alert-danger d-flex flex-column flex-sm-row align-items-sm-center gap-3" role="alert">
      <div class="flex-grow-1">
        <strong>{{ title() }}</strong>
        <div>{{ message() }}</div>
      </div>
      <button type="button" class="btn btn-outline-danger" (click)="retry.emit()">Try again</button>
    </div>
  `,
})
export class ErrorStateComponent {
  readonly title = input('Something went wrong');
  readonly message = input.required<string>();
  readonly retry = output<void>();
}
