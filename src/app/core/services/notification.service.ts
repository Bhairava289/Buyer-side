import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'danger' | 'info';

export interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

/** Small toast system. Any component can call notify.error('...'). */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private nextId = 1;
  private readonly _toasts = signal<Toast[]>([]);
  readonly toasts = this._toasts.asReadonly();

  success(message: string): void {
    this.show('success', message);
  }

  error(message: string): void {
    this.show('danger', message);
  }

  info(message: string): void {
    this.show('info', message);
  }

  dismiss(id: number): void {
    this._toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private show(type: ToastType, message: string, durationMs = 4000): void {
    // Empty message (e.g. 401 handled elsewhere) or duplicate -> ignore
    if (!message || this._toasts().some((t) => t.message === message)) {
      return;
    }
    const id = this.nextId++;
    this._toasts.update((list) => [...list, { id, type, message }]);
    setTimeout(() => this.dismiss(id), durationMs);
  }
}
