import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { initialRedirectGuard } from './initial-redirect.guard';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/auth.models';

describe('initialRedirectGuard', () => {
  let authService: AuthService;

  const mockRoute = {} as ActivatedRouteSnapshot;
  const mockState = { url: '/' } as RouterStateSnapshot;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AuthService]
    });

    authService = TestBed.inject(AuthService);
  });

  afterEach(() => {
    authService.clearSession();
  });

  it('debe redirigir a /users cuando el rol es ADMIN', () => {
    authService.setMockSession('ADMIN', 'Administrador');

    const result = TestBed.runInInjectionContext(() => initialRedirectGuard(mockRoute, mockState));

    expect(result instanceof UrlTree).toBe(true);
    expect((result as UrlTree).toString()).toBe('/users');
  });

  it('debe redirigir a /appointments cuando el rol es VETERINARIO', () => {
    authService.setMockSession('VETERINARIO', 'Dra. Camila');

    const result = TestBed.runInInjectionContext(() => initialRedirectGuard(mockRoute, mockState));

    expect(result instanceof UrlTree).toBe(true);
    expect((result as UrlTree).toString()).toBe('/appointments');
  });

  it('debe redirigir a /billing/cash-register cuando el rol es RECEPCIONISTA', () => {
    authService.setMockSession('RECEPCIONISTA', 'Carlos');

    const result = TestBed.runInInjectionContext(() => initialRedirectGuard(mockRoute, mockState));

    expect(result instanceof UrlTree).toBe(true);
    expect((result as UrlTree).toString()).toBe('/billing/cash-register');
  });

  it('debe redirigir a /billing/cash-register cuando el rol es CAJERO', () => {
    authService.setMockSession('CAJERO' as unknown as UserRole, 'Cajero');

    const result = TestBed.runInInjectionContext(() => initialRedirectGuard(mockRoute, mockState));

    expect(result instanceof UrlTree).toBe(true);
    expect((result as UrlTree).toString()).toBe('/billing/cash-register');
  });

  it('debe redirigir por defecto a /users cuando no hay sesión activa', () => {
    authService.clearSession();

    const result = TestBed.runInInjectionContext(() => initialRedirectGuard(mockRoute, mockState));

    expect(result instanceof UrlTree).toBe(true);
    expect((result as UrlTree).toString()).toBe('/users');
  });
});
