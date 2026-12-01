import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [ToastService]
    });
    service = TestBed.inject(ToastService);
  });

  afterEach(() => {
    service.clearAll();
    vi.useRealTimers();
  });

  it('debe agregar toasts con tipo, título y mensaje y auto-cerrar a los 4000ms', () => {
    service.success('Guardado', 'Registro almacenado con éxito');
    expect(service.toasts().length).toBe(1);
    expect(service.toasts()[0].type).toBe('success');
    expect(service.toasts()[0].title).toBe('Guardado');

    vi.advanceTimersByTime(4000);
    expect(service.toasts().length).toBe(0);
  });

  it('debe permitir descartar un toast manualmente y ejecutar acción opcional', () => {
    const actionSpy = vi.fn();
    const id = service.show({
      title: 'Acción reversible',
      type: 'warning',
      actionLabel: 'Deshacer',
      onAction: actionSpy
    });

    expect(service.toasts().length).toBe(1);
    service.toasts()[0].onAction?.();
    expect(actionSpy).toHaveBeenCalledTimes(1);

    service.dismiss(id);
    expect(service.toasts().length).toBe(0);
  });
});
