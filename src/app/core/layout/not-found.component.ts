import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { EmptyStateComponent } from '../../shared/components/empty-state.component';

@Component({
  selector: 'app-not-found',
  imports: [EmptyStateComponent, RouterLink],
  template: `
    <div class="page-container">
      <app-empty-state title="Page not found" message="The page you are looking for does not exist." icon="🧭">
        <a class="btn btn-primary" routerLink="/products">Go to products</a>
      </app-empty-state>
    </div>
  `,
})
export class NotFoundComponent {}
