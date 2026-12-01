import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RolesPermissionsComponent } from './roles-permissions.component';
import { RoleManagementService } from '../../core/services/role-management.service';

describe('RolesPermissionsComponent', () => {
  let fixture: ComponentFixture<RolesPermissionsComponent>;
  let component: RolesPermissionsComponent;
  let roleService: RoleManagementService;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [RolesPermissionsComponent],
      providers: [RoleManagementService]
    }).compileComponents();

    roleService = TestBed.inject(RoleManagementService);
    fixture = TestBed.createComponent(RolesPermissionsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('debe renderizar los 4 roles configurados con el acordeón contraído por defecto y botón Crear Nuevo Rol sin "+" duplicado', () => {
    const counter: HTMLElement | null = fixture.nativeElement.querySelector('[data-testid="roles-counter"]');
    expect(counter?.textContent).toContain('Roles configurados (4)');
    expect(component.expandedRoleId()).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="role-expanded-ADMIN"]')).toBeNull();

    const createBtn: HTMLButtonElement | null = fixture.nativeElement.querySelector('[data-testid="create-role-btn"]');
    expect(createBtn?.textContent?.trim()).toBe('Crear Nuevo Rol');
  });

  it('debe iniciar en modo solo lectura bloqueando checkboxes hasta pulsar Editar Permisos', () => {
    expect(component.isMatrixEditing()).toBe(false);
    const firstCheckbox: HTMLInputElement | null = fixture.nativeElement.querySelector(
      '[data-testid="perm-appointments-canView"]'
    );
    const toggleAllBtn: HTMLButtonElement | null = fixture.nativeElement.querySelector(
      '[data-testid="toggle-all-permissions-btn"]'
    );

    expect(firstCheckbox?.disabled).toBe(true);
    expect(toggleAllBtn?.disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('[data-testid="save-permissions-btn"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="readonly-matrix-notice"]')).not.toBeNull();

    // Intentar mutar sin activar edición no debe cambiar nada
    const invRole = roleService.getRoleByCode('INVENTARIO')!;
    component.selectRole(invRole);
    fixture.detectChanges();
    component.togglePermission('appointments', 'canView');
    expect(component.draftPermissions().find((p) => p.moduleKey === 'appointments')?.canView).toBe(false);
  });

  it('debe expandir el acordeón al hacer clic en la flecha y mostrar descripción y acciones', () => {
    const toggleBtn: HTMLButtonElement | null = fixture.nativeElement.querySelector(
      '[data-testid="toggle-accordion-VETERINARIO"]'
    );
    expect(toggleBtn).not.toBeNull();
    toggleBtn?.click();
    fixture.detectChanges();

    const expandedPanel: HTMLElement | null = fixture.nativeElement.querySelector(
      '[data-testid="role-expanded-VETERINARIO"]'
    );
    expect(expandedPanel).not.toBeNull();
    expect(expandedPanel?.textContent).toContain('Gestión asistencial y clínica');
    expect(fixture.nativeElement.querySelector('[data-testid="edit-role-btn-VETERINARIO"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="delete-role-btn-VETERINARIO"]')).not.toBeNull();
  });

  it('debe filtrar roles mediante el buscador rápido', () => {
    component.onSearchChange('Inventario');
    fixture.detectChanges();

    expect(component.filteredRoles().length).toBe(1);
    expect(component.filteredRoles()[0].code).toBe('INVENTARIO');
  });

  it('debe permitir modificar permisos al activar Editar Permisos, guardar cambios y regresar a solo lectura', () => {
    const invRole = roleService.getRoleByCode('INVENTARIO')!;
    component.selectRole(invRole);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="matrix-role-title"]')?.textContent).toContain(
      'Encargado de Inventario'
    );

    const editPermBtn: HTMLButtonElement | null = fixture.nativeElement.querySelector(
      '[data-testid="edit-permissions-btn"]'
    );
    expect(editPermBtn).not.toBeNull();
    editPermBtn?.click();
    fixture.detectChanges();

    expect(component.isMatrixEditing()).toBe(true);
    component.togglePermission('appointments', 'canView');
    component.savePermissions();
    fixture.detectChanges();

    expect(component.isMatrixEditing()).toBe(false);
    const feedback = fixture.nativeElement.querySelector('[data-testid="roles-feedback-banner"]');
    expect(feedback?.textContent).toContain('actualizados correctamente');
    expect(
      roleService.getRoleByCode('INVENTARIO')?.permissions.find((p) => p.moduleKey === 'appointments')?.canView
    ).toBe(true);
  });

  it('debe revertir cambios sin guardar al pulsar Cancelar o al cambiar de rol seleccionado', () => {
    const invRole = roleService.getRoleByCode('INVENTARIO')!;
    const vetRole = roleService.getRoleByCode('VETERINARIO')!;

    component.selectRole(invRole);
    component.enableMatrixEditing();
    component.togglePermission('appointments', 'canView');
    expect(component.draftPermissions().find((p) => p.moduleKey === 'appointments')?.canView).toBe(true);

    component.cancelMatrixEditing();
    expect(component.isMatrixEditing()).toBe(false);
    expect(component.draftPermissions().find((p) => p.moduleKey === 'appointments')?.canView).toBe(false);

    component.enableMatrixEditing();
    component.selectRole(vetRole);
    expect(component.isMatrixEditing()).toBe(false);
  });

  it('debe abrir el modal de creación con los 18 íconos y crear un nuevo rol', () => {
    component.openCreateRoleModal();
    fixture.detectChanges();

    const iconButtons = fixture.nativeElement.querySelectorAll('[data-testid="role-icon-grid"] button');
    expect(iconButtons.length).toBe(18);

    component.roleForm.patchValue({
      name: 'Supervisor Clínico',
      jobDescription: 'Supervisión integral de calidad asistencial y protocolos veterinarios.',
      iconKey: 'badge-check',
      templateType: 'readonly'
    });
    component.submitRoleModal();
    fixture.detectChanges();

    expect(component.isRoleModalOpen()).toBe(false);
    expect(roleService.roles().length).toBe(5);
    expect(roleService.getRoleByCode('SUPERVISOR_CLINICO')?.iconKey).toBe('badge-check');
  });

  it('debe mostrar error al intentar eliminar un rol con usuarios asignados y permitir eliminar uno sin usuarios', () => {
    const vetRole = roleService.getRoleByCode('VETERINARIO')!;
    component.requestDeleteRole(new Event('click'), vetRole);
    fixture.detectChanges();

    expect(component.rolePendingDelete()).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="roles-error-banner"]')?.textContent).toContain(
      'usuario(s) asignado(s)'
    );

    const invRole = roleService.getRoleByCode('INVENTARIO')!;
    component.requestDeleteRole(new Event('click'), invRole);
    fixture.detectChanges();

    expect(component.rolePendingDelete()?.id).toBe(invRole.id);
    component.confirmDeleteRole();
    fixture.detectChanges();

    expect(roleService.getRoleByCode('INVENTARIO')).toBeUndefined();
  });

  it('debe exponer los atributos data-tour requeridos para el recorrido interactivo', () => {
    expect(fixture.nativeElement.querySelector('[data-tour="roles-list-panel"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-tour="roles-create-btn"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-tour="roles-matrix-panel"]')).not.toBeNull();

    component.openCreateRoleModal();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-tour="roles-modal-form"]')).not.toBeNull();
  });
});
