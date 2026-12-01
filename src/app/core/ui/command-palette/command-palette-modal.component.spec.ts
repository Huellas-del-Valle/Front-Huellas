import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { CommandPaletteModalComponent } from './command-palette-modal.component';
import { GlobalSearchService } from './global-search.service';
import { AuthService } from '../../services/auth.service';

describe('CommandPaletteModalComponent & GlobalSearchService', () => {
  let fixture: ComponentFixture<CommandPaletteModalComponent>;
  let component: CommandPaletteModalComponent;
  let searchService: GlobalSearchService;
  let authService: AuthService;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommandPaletteModalComponent],
      providers: [provideRouter([]), GlobalSearchService, AuthService]
    }).compileComponents();

    searchService = TestBed.inject(GlobalSearchService);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    authService.setMockSession('ADMIN', 'Admin Test');

    fixture = TestBed.createComponent(CommandPaletteModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    authService.clearSession();
    searchService.close();
  });

  it('debe abrir y cerrar con el atajo de teclado Ctrl+K y Escape', () => {
    expect(searchService.isOpen()).toBe(false);

    component.onWindowKeyDown(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
    fixture.detectChanges();
    expect(searchService.isOpen()).toBe(true);
    expect(fixture.nativeElement.querySelector('[data-testid="command-palette-modal"]')).not.toBeNull();

    component.onWindowKeyDown(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(searchService.isOpen()).toBe(false);
  });

  it('debe filtrar módulos por rol y encontrar clientes/mascotas por nombre o documento', () => {
    const vetModules = searchService.search('Usuarios', 'VETERINARIO');
    expect(vetModules.some((r) => r.id === 'mod-users')).toBe(false);

    const adminModules = searchService.search('Usuarios', 'ADMIN');
    expect(adminModules.some((r) => r.id === 'mod-users')).toBe(true);

    const petResults = searchService.search('Max', 'VETERINARIO');
    expect(petResults.some((r) => r.category === 'PET' && r.title === 'Max')).toBe(true);
  });

  it('debe navegar con ArrowDown y Enter al resultado seleccionado', () => {
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    searchService.open();
    searchService.query.set('Inventario');
    fixture.detectChanges();

    component.onWindowKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(navigateSpy).toHaveBeenCalledWith('/inventory');
    expect(searchService.isOpen()).toBe(false);
  });
});
