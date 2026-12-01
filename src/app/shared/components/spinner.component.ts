import { Component, input } from '@angular/core';

@Component({
  selector: 'app-spinner',
  template: `
    <div class="d-flex flex-column align-items-center justify-content-center py-5" role="status">
      <div class="spinner-border text-primary" aria-hidden="true"></div>
      <span class="mt-3 text-muted">{{ message() }}</span>
    </div>
  `,
})
export class SpinnerComponent {
  readonly message = input('Loading...');
}
