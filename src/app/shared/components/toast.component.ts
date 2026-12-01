import { Component, inject } from '@angular/core';

import { NotificationService, ToastType } from '../../core/services/notification.service';

/** Renders messages from NotificationService. Added once in the root component. */
@Component({
  selector: 'app-toast',
  template: `
    <div class="toasts" aria-live="polite">
      @for (toast of notify.toasts(); track toast.id) {
        <div class="toast-item" [attr.data-type]="toast.type" role="status">
          <span class="icon" aria-hidden="true">{{ icons[toast.type] }}</span>
          <span class="message">{{ toast.message }}</span>
          <button type="button" class="close" aria-label="Close message"
                  (click)="notify.dismiss(toast.id)">&times;</button>
        </div>
      }
    </div>
  `,
  styles: `
    .toasts {
      position: fixed;
      top: 5rem;                    /* sits below the header, so Cart and Logout stay clickable */
      right: 1rem;
      z-index: 2000;
      display: grid;
      gap: 0.6rem;
      width: min(380px, calc(100vw - 2rem));
      pointer-events: none;         /* the empty area never blocks clicks */
    }

    .toast-item {
      pointer-events: auto;         /* the message itself is clickable */
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem 0.9rem;
      border-radius: 0.8rem;
      border: 1px solid;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
      animation: slide-in 0.25s ease-out;
    }

    .icon {
      flex: 0 0 auto;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
      font-weight: 800;
      color: #fff;
    }
    .message { flex: 1; font-weight: 500; line-height: 1.35; }

    .close {
      flex: 0 0 auto;
      width: 30px;
      height: 30px;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: inherit;
      font-size: 1.4rem;
      line-height: 1;
      cursor: pointer;
      opacity: 0.65;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .close:hover { opacity: 1; background: rgba(0, 0, 0, 0.08); }
    .close:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }

    .toast-item[data-type='success'] { background: #ecfdf3; border-color: #86efac; color: #166534; }
    .toast-item[data-type='success'] .icon { background: #22c55e; }

    .toast-item[data-type='danger'] { background: #fef2f2; border-color: #fca5a5; color: #991b1b; }
    .toast-item[data-type='danger'] .icon { background: #ef4444; }

    .toast-item[data-type='info'] { background: #e0f2fe; border-color: #7dd3fc; color: #075985; }
    .toast-item[data-type='info'] .icon { background: #0ea5e9; }

    @keyframes slide-in {
      from { opacity: 0; transform: translateX(24px); }
      to { opacity: 1; transform: translateX(0); }
    }
    @media (prefers-reduced-motion: reduce) {
      .toast-item { animation: none; }
    }
  `,
})
export class ToastComponent {
  protected readonly notify = inject(NotificationService);

  protected readonly icons: Record<ToastType, string> = {
    success: '✓',
    danger: '!',
    info: 'i',
  };
}