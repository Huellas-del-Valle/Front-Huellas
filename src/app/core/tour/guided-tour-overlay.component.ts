import { Component, ChangeDetectionStrategy, inject, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GuidedTourService } from './guided-tour.service';

interface TargetRect {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

@Component({
  selector: 'app-guided-tour-overlay',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './guided-tour-overlay.component.html',
  styleUrls: ['./guided-tour-overlay.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GuidedTourOverlayComponent {
  readonly tourService = inject(GuidedTourService);

  /** Rectángulo de posición del elemento resaltado en pantalla */
  readonly targetRect = signal<TargetRect | null>(null);

  constructor() {
    // Reacciona ante cambios en el paso actual o visibilidad para recalcular el elemento resaltado
    effect(() => {
      const isOpen = this.tourService.isOpen();
      const step = this.tourService.currentStep();

      if (!isOpen || !step || !step.targetSelector) {
        this.targetRect.set(null);
        return;
      }

      // Esperar microtask para asegurar que el DOM esté disponible
      setTimeout(() => {
        const el = document.querySelector(step.targetSelector!);
        if (el) {
          const rect = el.getBoundingClientRect();
          this.targetRect.set({
            top: Math.max(0, rect.top),
            left: Math.max(0, rect.left),
            width: rect.width,
            height: rect.height
          });
        } else {
          this.targetRect.set(null);
        }
      }, 50);
    });
  }

  next(): void {
    this.tourService.nextStep();
  }

  prev(): void {
    this.tourService.prevStep();
  }

  skip(): void {
    this.tourService.skipTour();
  }

  finish(): void {
    this.tourService.finishTour();
  }

  get progressPercentage(): number {
    const total = this.tourService.totalSteps();
    if (total === 0) return 0;
    return Math.round(((this.tourService.currentStepIndex() + 1) / total) * 100);
  }
}
