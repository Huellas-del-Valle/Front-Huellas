import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { GuidedTourService } from './guided-tour.service';

export interface PopoverPositionStyle {
  readonly top: string;
  readonly left: string;
  readonly transform?: string;
}

const POPOVER_WIDTH_PX = 360;
const ESTIMATED_POPOVER_HEIGHT_PX = 250;
const VIEWPORT_MARGIN_PX = 12;
const GAP_PX = 14;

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

  readonly popoverStyle = computed<PopoverPositionStyle>(() => {
    const step = this.tourService.currentStep();
    const rect = this.tourService.targetRect();

    if (!step || !rect || step.placement === 'center' || typeof window === 'undefined') {
      return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)'
      };
    }

    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const cardWidth = Math.min(POPOVER_WIDTH_PX, vw - VIEWPORT_MARGIN_PX * 2);

    let top = rect.top + rect.height + GAP_PX;
    let left = rect.left;

    switch (step.placement) {
      case 'top':
        top = rect.top - ESTIMATED_POPOVER_HEIGHT_PX - GAP_PX;
        left = rect.left + rect.width / 2 - cardWidth / 2;
        break;
      case 'bottom':
        top = rect.top + rect.height + GAP_PX;
        left = rect.left + rect.width / 2 - cardWidth / 2;
        break;
      case 'left':
        top = rect.top + rect.height / 2 - ESTIMATED_POPOVER_HEIGHT_PX / 2;
        left = rect.left - cardWidth - GAP_PX;
        break;
      case 'right':
        top = rect.top + rect.height / 2 - ESTIMATED_POPOVER_HEIGHT_PX / 2;
        left = rect.left + rect.width + GAP_PX;
        break;
    }

    const clampedLeft = Math.max(
      VIEWPORT_MARGIN_PX,
      Math.min(left, vw - cardWidth - VIEWPORT_MARGIN_PX)
    );
    const clampedTop = Math.max(
      VIEWPORT_MARGIN_PX,
      Math.min(top, vh - ESTIMATED_POPOVER_HEIGHT_PX - VIEWPORT_MARGIN_PX)
    );

    return {
      top: `${Math.round(clampedTop)}px`,
      left: `${Math.round(clampedLeft)}px`
    };
  });

  next(): void {
    void this.tourService.nextStep();
  }

  prev(): void {
    void this.tourService.prevStep();
  }

  skip(): void {
    this.tourService.skipTour();
  }

  finish(): void {
    this.tourService.finishTour();
  }

  startFullRoleTour(): void {
    this.tourService.startFullRoleTour();
  }

  startCurrentPageTour(): void {
    this.tourService.startCurrentPageTour();
  }

  closeLauncher(): void {
    this.tourService.closeTourLauncher();
  }
}
