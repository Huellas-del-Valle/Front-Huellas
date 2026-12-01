import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'info' | 'warning' | 'error';

export interface ToastShowOptions {
  readonly title: string;
  readonly message?: string;
  readonly type?: ToastType;
  readonly durationMs?: number;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
}

export interface ToastMessage {
  readonly id: string;
  readonly title: string;
  readonly message?: string;
  readonly type: ToastType;
  readonly durationMs: number;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
}

const DEFAULT_DURATION_MS = 4000;

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private readonly _toasts = signal<readonly ToastMessage[]>([]);
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();

  readonly toasts = this._toasts.asReadonly();

  show(options: ToastShowOptions): string {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const durationMs = options.durationMs ?? DEFAULT_DURATION_MS;

    const toast: ToastMessage = {
      id,
      title: options.title,
      message: options.message,
      type: options.type ?? 'info',
      durationMs,
      actionLabel: options.actionLabel,
      onAction: options.onAction
    };

    this._toasts.update((list) => [...list, toast]);

    if (durationMs > 0) {
      const timer = setTimeout(() => {
        this.dismiss(id);
      }, durationMs);
      this.timers.set(id, timer);
    }

    return id;
  }

  success(title: string, message?: string): string {
    return this.show({ title, message, type: 'success' });
  }

  info(title: string, message?: string): string {
    return this.show({ title, message, type: 'info' });
  }

  warning(title: string, message?: string): string {
    return this.show({ title, message, type: 'warning' });
  }

  error(title: string, message?: string): string {
    return this.show({ title, message, type: 'error' });
  }

  dismiss(id: string): void {
    const timer = this.timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this._toasts.update((list) => list.filter((t) => t.id !== id));
  }

  clearAll(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this._toasts.set([]);
  }
}
