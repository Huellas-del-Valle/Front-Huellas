import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { GuidedTourOverlayComponent } from './guided-tour-overlay.component';
import { GuidedTourService } from './guided-tour.service';

describe('GuidedTourOverlayComponent', () => {
  let fixture: ComponentFixture<GuidedTourOverlayComponent>;
  let component: GuidedTourOverlayComponent;
  let tourService: GuidedTourService;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [GuidedTourOverlayComponent],
      providers: [provideRouter([]), GuidedTourService]
    }).compileComponents();

    tourService = TestBed.inject(GuidedTourService);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(GuidedTourOverlayComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    tourService.skipTour();
    localStorage.clear();
  });

  it('no debe renderizar popover ni selector cuando están cerrados', () => {
    expect(fixture.nativeElement.querySelector('[data-testid="tour-popover-card"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="tour-mode-selector-modal"]')).toBeNull();
  });

  it('debe renderizar el selector dual de modo al abrir openTourLauncher()', () => {
    tourService.openTourLauncher('ADMIN');
    fixture.detectChanges();

    const launcher = fixture.nativeElement.querySelector('[data-testid="tour-mode-selector-modal"]');
    expect(launcher).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="launcher-full-tour-btn"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="launcher-current-page-tour-btn"]')).not.toBeNull();
  });

  it('debe mostrar badge del módulo, contador de pasos y botones de navegación al iniciar el tour', () => {
    tourService.startFullRoleTour('ADMIN');
    fixture.detectChanges();

    const card: HTMLElement | null = fixture.nativeElement.querySelector('[data-testid="tour-popover-card"]');
    expect(card).not.toBeNull();
    expect(card?.textContent).toContain('Paso 1 de');
    expect(fixture.nativeElement.querySelector('[data-testid="tour-module-badge"]')?.textContent).toContain(
      tourService.currentStep()?.moduleLabel ?? ''
    );
  });

  it('debe renderizar el Spotlight SVG cuando existe targetRect', () => {
    tourService.startFullRoleTour('ADMIN');
    tourService.targetRect.set({ top: 40, left: 60, width: 140, height: 48 });
    fixture.detectChanges();

    const svg = fixture.nativeElement.querySelector('[data-testid="tour-spotlight-svg"]');
    expect(svg).not.toBeNull();
    expect(component.popoverStyle().top).toBeDefined();
    expect(component.popoverStyle().left).toBeDefined();
  });

  it('debe avanzar con Siguiente, retroceder con Anterior y cerrar con Omitir', async () => {
    tourService.startFullRoleTour('VETERINARIO');
    fixture.detectChanges();

    const nextBtn: HTMLButtonElement | null = fixture.nativeElement.querySelector('[data-testid="tour-next-btn"]');
    nextBtn?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(tourService.currentStepIndex()).toBe(1);

    const prevBtn: HTMLButtonElement | null = fixture.nativeElement.querySelector('[data-testid="tour-prev-btn"]');
    prevBtn?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(tourService.currentStepIndex()).toBe(0);

    const skipBtn: HTMLButtonElement | null = fixture.nativeElement.querySelector('[data-testid="tour-skip-btn"]');
    skipBtn?.click();
    fixture.detectChanges();

    expect(tourService.isOpen()).toBe(false);
    expect(localStorage.getItem('huellas_tour_completed_VETERINARIO')).toBe('true');
  });
});
