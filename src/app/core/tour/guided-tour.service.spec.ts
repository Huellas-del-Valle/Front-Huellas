import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { GuidedTourService } from './guided-tour.service';
import { TourUserRole } from './guided-tour.model';

describe('GuidedTourService', () => {
  let service: GuidedTourService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [GuidedTourService]
    });
    service = TestBed.inject(GuidedTourService);

    // Limpiar localStorage antes de cada prueba
    try {
      localStorage.clear();
    } catch {}
  });

  afterEach(() => {
    try {
      localStorage.clear();
    } catch {}
  });

  it('debe crearse exitosamente con estado inicial cerrado', () => {
    expect(service).toBeTruthy();
    expect(service.isOpen()).toBe(false);
    expect(service.currentStepIndex()).toBe(0);
    expect(service.activeRole()).toBe('ADMIN');
  });

  describe('Definición de Pasos por Rol', () => {
    it('debe contener 5 pasos específicos para el rol ADMIN', () => {
      service.startTour('ADMIN');
      expect(service.totalSteps()).toBe(5);
      expect(service.currentStep()?.id).toBe('admin-welcome');
      expect(service.currentStep()?.title).toContain('Panel Administrativo');
    });

    it('debe contener 4 pasos específicos para el rol VETERINARIO', () => {
      service.startTour('VETERINARIO');
      expect(service.totalSteps()).toBe(4);
      expect(service.currentStep()?.id).toBe('vet-welcome');
      expect(service.currentStep()?.title).toContain('Área Clínica');
    });

    it('debe contener 4 pasos específicos para el rol RECEPCIONISTA', () => {
      service.startTour('RECEPCIONISTA');
      expect(service.totalSteps()).toBe(4);
      expect(service.currentStep()?.id).toBe('cajero-welcome');
      expect(service.currentStep()?.title).toContain('Recepción y Tesorería');
    });
  });

  describe('Navegación y Avance de Pasos', () => {
    beforeEach(() => {
      service.startTour('ADMIN');
    });

    it('debe avanzar al siguiente paso con nextStep()', () => {
      expect(service.currentStepIndex()).toBe(0);

      service.nextStep();
      expect(service.currentStepIndex()).toBe(1);
      expect(service.currentStep()?.id).toBe('admin-sidebar');

      service.nextStep();
      expect(service.currentStepIndex()).toBe(2);
    });

    it('debe retroceder al paso anterior con prevStep() sin bajar de 0', () => {
      service.nextStep();
      service.nextStep();
      expect(service.currentStepIndex()).toBe(2);

      service.prevStep();
      expect(service.currentStepIndex()).toBe(1);

      service.prevStep();
      expect(service.currentStepIndex()).toBe(0);

      service.prevStep();
      expect(service.currentStepIndex()).toBe(0);
    });

    it('debe finalizar el tutorial al ejecutar nextStep() en el último paso', () => {
      // Avanzar hasta el último paso (índice 4 de 5)
      service.nextStep();
      service.nextStep();
      service.nextStep();
      service.nextStep();
      expect(service.currentStepIndex()).toBe(4);
      expect(service.isOpen()).toBe(true);

      // Siguiente en el último paso finaliza
      service.nextStep();
      expect(service.isOpen()).toBe(false);
      expect(localStorage.getItem('huellas_tour_seen_ADMIN')).toBe('true');
    });
  });

  describe('Omisión y Finalización con Persistencia en LocalStorage', () => {
    it('debe cerrar el tour y guardar en localStorage al omitir con skipTour()', () => {
      service.startTour('VETERINARIO');
      expect(service.isOpen()).toBe(true);

      service.skipTour();
      expect(service.isOpen()).toBe(false);
      expect(service.isTourSeen('VETERINARIO')).toBe(true);
      expect(localStorage.getItem('huellas_tour_seen_VETERINARIO')).toBe('true');
    });

    it('debe cerrar el tour y guardar en localStorage al finalizar con finishTour()', () => {
      service.startTour('RECEPCIONISTA');
      expect(service.isOpen()).toBe(true);

      service.finishTour();
      expect(service.isOpen()).toBe(false);
      expect(service.isTourSeen('RECEPCIONISTA')).toBe(true);
      expect(localStorage.getItem('huellas_tour_seen_RECEPCIONISTA')).toBe('true');
    });
  });

  describe('Auto-inicio Condicional y Reactivación Manual', () => {
    it('debe auto-iniciar el tutorial si nunca se ha visto (checkAutoStart)', () => {
      expect(service.isOpen()).toBe(false);

      service.checkAutoStart('ADMIN');
      expect(service.isOpen()).toBe(true);
      expect(service.activeRole()).toBe('ADMIN');
    });

    it('no debe auto-iniciar si ya fue visto previamente en localStorage', () => {
      localStorage.setItem('huellas_tour_seen_ADMIN', 'true');

      service.checkAutoStart('ADMIN');
      expect(service.isOpen()).toBe(false);
    });

    it('debe permitir reactivación manual (startTour) incluso si ya fue marcado como visto', () => {
      localStorage.setItem('huellas_tour_seen_ADMIN', 'true');
      expect(service.isOpen()).toBe(false);

      service.startTour('ADMIN');
      expect(service.isOpen()).toBe(true);
      expect(service.currentStepIndex()).toBe(0);
    });
  });
});
