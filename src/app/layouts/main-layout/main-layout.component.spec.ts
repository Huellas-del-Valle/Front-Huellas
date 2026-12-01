import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { MainLayoutComponent } from './main-layout.component';
import { AuthService } from '../../core/services/auth.service';
import { GuidedTourService } from '../../core/tour/guided-tour.service';

describe('MainLayoutComponent', () => {
  let fixture: ComponentFixture<MainLayoutComponent>;
  let component: MainLayoutComponent;
  let authService: AuthService;
  let tourService: GuidedTourService;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [MainLayoutComponent],
      providers: [provideRouter([]), AuthService, GuidedTourService]
    }).compileComponents();

    authService = TestBed.inject(AuthService);
    tourService = TestBed.inject(GuidedTourService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    authService.clearSession();
    localStorage.clear();
  });

  it('debe filtrar los 9 módulos de navegación para ADMIN incluyendo Reportes y Auditoría', () => {
    authService.setMockSession('ADMIN', 'Admin Test');
    fixture = TestBed.createComponent(MainLayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const items = component.navItems();
    expect(items.length).toBe(9);
    expect(items.some((item) => item.path === '/reports' && item.label === 'Reportes y Auditoría')).toBe(true);
    expect(items.some((item) => item.path === '/dashboard' || item.path === '/home')).toBe(false);
  });

  it('debe filtrar los 6 módulos clínicos para VETERINARIO', () => {
    authService.setMockSession('VETERINARIO', 'Dra. Camila');
    fixture = TestBed.createComponent(MainLayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const items = component.navItems();
    expect(items.length).toBe(6);
    expect(items[0].path).toBe('/appointments');
    expect(items.some((item) => item.path === '/medical-records')).toBe(true);
    expect(items.some((item) => item.path === '/users')).toBe(false);
  });

  it('debe filtrar los 6 módulos de recepción para RECEPCIONISTA', () => {
    authService.setMockSession('RECEPCIONISTA', 'Carlos');
    fixture = TestBed.createComponent(MainLayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const items = component.navItems();
    expect(items.length).toBe(6);
    expect(items[0].path).toBe('/billing/cash-register');
    expect(items.some((item) => item.path === '/billing')).toBe(true);
    expect(items.some((item) => item.path === '/roles')).toBe(false);
  });

  it('debe actualizar el breadcrumb dinámico según la URL actual', () => {
    authService.setMockSession('ADMIN', 'Admin Test');
    fixture = TestBed.createComponent(MainLayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    component.currentUrl.set('/users');
    expect(component.currentBreadcrumb()).toBe('Gestión de Usuarios');

    component.currentUrl.set('/reports');
    expect(component.currentBreadcrumb()).toBe('Reportes y Auditoría');

    component.currentUrl.set('/appointments');
    expect(component.currentBreadcrumb()).toBe('Agenda de Citas');

    component.currentUrl.set('/billing/cash-register');
    expect(component.currentBreadcrumb()).toBe('Caja y Arqueo');
  });

  it('debe iniciar el tour automáticamente en ngOnInit la primera vez y abrir el selector dual con openTour()', () => {
    authService.setMockSession('VETERINARIO', 'Dra. Camila');
    const autoStartSpy = vi.spyOn(tourService, 'checkAutoStart');
    const launcherSpy = vi.spyOn(tourService, 'openTourLauncher');

    fixture = TestBed.createComponent(MainLayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(autoStartSpy).toHaveBeenCalledWith('VETERINARIO');

    component.openTour();
    expect(launcherSpy).toHaveBeenCalledWith('VETERINARIO');
    expect(tourService.isModeSelectorOpen()).toBe(true);
  });

  it('debe limpiar sesión y navegar a /login al hacer logout()', () => {
    authService.setMockSession('ADMIN', 'Admin Test');
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(MainLayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    component.logout();

    expect(authService.getUserRole()).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});
