import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  template: `
    <footer class="app-footer">
      <div class="inner">Buyer App - training project &copy; {{ year }}</div>
    </footer>
  `,
  styles: `
    .app-footer {
      background: var(--ink, #0f2a3d);
      color: rgba(255, 255, 255, 0.75);
      padding: 1.25rem 0;
      margin-top: 2rem;
      font-size: 0.9rem;
    }
    .inner { max-width: 1200px; margin: 0 auto; padding: 0 1rem; text-align: center; }
  `,
})
export class FooterComponent {
  readonly year = new Date().getFullYear();
}