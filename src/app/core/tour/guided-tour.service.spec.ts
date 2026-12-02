import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { GuidedTourService } from './guided-tour.service';

describe('GuidedTourService', () => {
  let service: GuidedTourService;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), GuidedTourService]
    });
    service = TestBed.inject(GuidedTourService);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    service.skipTour();
    localStorage.clear();
  });

  it('debe crearse con estado inicial cerrado', () => {
    expect(service).toBeTruthy();
    expect(service.isOpen()).toBe(false);
    expect(service.isModeSelectorOpen()).toBe(false);
    expect(service.currentStepIndex()).toBe(0);
    expect(service.activeRole()).toBe('ADMIN');
  });

  it('debe abrir y cerrar el selector dual de modo (openTourLauncher / closeTourLauncher)', () => {
    service.openTourLauncher('VETERINARIO');
    expect(service.isModeSelectorOpen()).toBe(true);
    expect(service.activeRole()).toBe('VETERINARIO');

    service.closeTourLauncher();
    expect(service.isModeSelectorOpen()).toBe(false);
  });

  it('debe filtrar pasos por rol en startFullRoleTour()', () => {
    service.startFullRoleTour('ADMIN');
    expect(service.isOpen()).toBe(true);
    expect(service.totalSteps()).toBeGreaterThan(3);
    expect(service.activeSteps().every((s) => s.roles.includes('ADMIN'))).toBe(true);

    service.startFullRoleTour('VETERINARIO');
    expect(service.activeSteps().every((s) => s.roles.includes('VETERINARIO'))).toBe(true);

    service.startFullRoleTour('RECEPCIONISTA');
    expect(service.activeSteps().every((s) => s.roles.includes('RECEPCIONISTA'))).toBe(true);
  });

  it('debe navegar con nextStep / prevStep y persistir finalización en localStorage', async () => {
    service.startFullRoleTour('VETERINARIO');
    expect(service.currentStepIndex()).toBe(0);
    expect(service.progressPercent()).toBeGreaterThan(0);

    await service.nextStep();
    expect(service.currentStepIndex()).toBe(1);

    await service.prevStep();
    expect(service.currentStepIndex()).toBe(0);

    service.finishTour();
    expect(service.isOpen()).toBe(false);
    expect(localStorage.getItem('huellas_tour_completed_VETERINARIO')).toBe('true');
  });

  it('debe omitir el tour y marcarlo como completado en localStorage', () => {
    service.startFullRoleTour('RECEPCIONISTA');
    service.skipTour();

    expect(service.isOpen()).toBe(false);
    expect(localStorage.getItem('huellas_tour_completed_RECEPCIONISTA')).toBe('true');
  });

  it('debe ejecutar checkAutoStart solo la primera vez que ingresa el rol', () => {
    service.checkAutoStart('ADMIN');
    expect(service.isOpen()).toBe(true);

    service.finishTour();
    expect(service.isOpen()).toBe(false);

    service.checkAutoStart('ADMIN');
    expect(service.isOpen()).toBe(false);
  });

  it('debe incluir los 10 pasos administrativos de ADMIN_MODULE_TOUR_STEPS en /roles, /users y /reports', () => {
    service.startFullRoleTour('ADMIN');
    const adminSteps = service.activeSteps().filter((s) => s.roles.includes('ADMIN'));
    const routes = new Set(adminSteps.map((s) => s.route));
    expect(routes.has('/roles')).toBe(true);
    expect(routes.has('/users')).toBe(true);
    expect(routes.has('/reports')).toBe(true);
    expect(adminSteps.some((s) => s.id === 'admin-roles-create' && s.requireTargetClick === true)).toBe(true);
    expect(adminSteps.some((s) => s.id === 'admin-users-create' && s.requireTargetClick === true)).toBe(true);
  });

  it('debe incluir los 12 pasos clínicos de CLINICAL_MODULE_TOUR_STEPS para VETERINARIO y RECEPCIONISTA', () => {
    service.startFullRoleTour('VETERINARIO');
    const vetSteps = service.activeSteps();
    const routes = new Set(vetSteps.map((s) => s.route));
    expect(routes.has('/clients')).toBe(true);
    expect(routes.has('/patients')).toBe(true);
    expect(routes.has('/appointments')).toBe(true);
    expect(vetSteps.some((s) => s.id === 'clinical-clients-create' && s.requireTargetClick === true)).toBe(true);
    expect(vetSteps.some((s) => s.id === 'clinical-pets-create' && s.requireTargetClick === true)).toBe(true);
    expect(vetSteps.some((s) => s.id === 'clinical-appointments-create' && s.requireTargetClick === true)).toBe(true);
    expect(vetSteps.some((s) => s.route === '/inventory')).toBe(true);
    expect(vetSteps.some((s) => s.route === '/billing/cash-register')).toBe(false);
  });

  it('debe ensamblar pasos de Tesorería primero para RECEPCIONISTA y cubrir los 5 módulos logísticos/financieros para ADMIN', () => {
    service.startFullRoleTour('RECEPCIONISTA');
    const recSteps = service.activeSteps();
    expect(recSteps[0].route).toBe('/billing/cash-register');
    expect(recSteps.some((s) => s.route === '/billing')).toBe(true);
    expect(recSteps.some((s) => s.route === '/billing/credits')).toBe(true);
    expect(recSteps.some((s) => s.route === '/roles')).toBe(false);

    service.startFullRoleTour('ADMIN');
    const adminRoutes = new Set(service.activeSteps().map((s) => s.route));
    expect(adminRoutes.has('/inventory')).toBe(true);
    expect(adminRoutes.has('/suppliers')).toBe(true);
    expect(adminRoutes.has('/billing/cash-register')).toBe(true);
    expect(adminRoutes.has('/billing')).toBe(true);
    expect(adminRoutes.has('/billing/credits')).toBe(true);
  });

  it('debe filtrar pasos de creación del tour si el rol pierde el permiso canCreate en la matriz RBAC', () => {
    service.startFullRoleTour('VETERINARIO');
    expect(service.activeSteps().some((s) => s.id === 'logistics-inventory-create')).toBe(false);
    expect(service.activeSteps().some((s) => s.id === 'logistics-inventory-kpis')).toBe(true);
  });

  it('debe detectar un modal abierto [data-tour-modal] mediante syncDomState y restaurar el paso original al cerrarse', () => {
    service.startFullRoleTour('ADMIN');
    const originalTitle = service.currentStep()?.title;

    const modalEl = document.createElement('div');
    modalEl.setAttribute('data-tour-modal', 'true');
    modalEl.getBoundingClientRect = () => ({
      top: 100,
      left: 100,
      width: 500,
      height: 400,
      right: 600,
      bottom: 500,
      x: 100,
      y: 100,
      toJSON: () => ({})
    });
    document.body.appendChild(modalEl);

    (service as unknown as { syncDomState: (s: unknown) => void }).syncDomState(
      service.activeSteps()[0]
    );

    expect(service.currentStep()?.title).toContain('Formulario de Edición');
    expect(service.targetRect()?.width).toBeGreaterThan(400);

    document.body.removeChild(modalEl);

    (service as unknown as { syncDomState: (s: unknown) => void }).syncDomState(
      service.activeSteps()[0]
    );

    expect(service.currentStep()?.title).toBe(originalTitle);
  });
});
