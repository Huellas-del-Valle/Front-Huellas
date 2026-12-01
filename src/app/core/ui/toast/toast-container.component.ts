import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastMessage, ToastService, ToastType } from './toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './toast-container.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);

  getBorderClass(type: ToastType): string {
    switch (type) {
      case 'success':
        return 'border-l-[#1B4332]';
      case 'warning':
        return 'border-l-amber-500';
      case 'error':
        return 'border-l-red-600';
      default:
        return 'border-l-sky-600';
    }
  }

  getIconColorClass(type: ToastType): string {
    switch (type) {
      case 'success':
        return 'text-[#1B4332] bg-[#E8F5EE]';
      case 'warning':
        return 'text-amber-700 bg-amber-50';
      case 'error':
        return 'text-red-700 bg-red-50';
      default:
        return 'text-sky-700 bg-sky-50';
    }
  }

  triggerAction(toast: ToastMessage): void {
    toast.onAction?.();
    this.toastService.dismiss(toast.id);
  }
}
