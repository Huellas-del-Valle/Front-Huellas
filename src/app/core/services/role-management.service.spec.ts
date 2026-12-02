import { TestBed } from '@angular/core/testing';
import { RoleManagementService } from './role-management.service';
import { ROLE_ICONS_CATALOG } from '../constants/role-icons.constant';

describe('RoleManagementService', () => {
  let service: RoleManagementService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [RoleManagementService]
    });
    service = TestBed.inject(RoleManagementService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('debe inicializar los 4 roles base sincronizados y persistirlos en localStorage', () => {
    const roles = service.roles();
    expect(roles.length).toBe(4);
    expect(roles.map((r) => r.code)).toEqual([
      'ADMIN',
      'VETERINARIO',
      'RECEPCIONISTA',
      'INVENTARIO'
    ]);
    expect(localStorage.getItem('huellas_rbac_roles_v1')).not.toBeNull();
    expect(ROLE_ICONS_CATALOG.length).toBe(18);
  });

  it('debe validar nombre único y descripción mínima de 10 caracteres al crear un rol', () => {
    const dupResult = service.createRole({
      name: 'médico veterinario',
      jobDescription: 'Descripción suficientemente larga para validar.',
      iconKey: 'paw',
      templateType: 'empty'
    });
    expect(dupResult.ok).toBe(false);

    const shortDescResult = service.createRole({
      name: 'Auxiliar Clínico',
      jobDescription: 'Corta',
      iconKey: 'paw',
      templateType: 'empty'
    });
    expect(shortDescResult.ok).toBe(false);

    const validResult = service.createRole({
      name: 'Auxiliar de Quirófano',
      jobDescription: 'Asistencia en procedimientos quirúrgicos y preparación de pacientes.',
      iconKey: 'heart-pulse',
      templateType: 'readonly'
    });
    expect(validResult.ok).toBe(true);
    expect(validResult.data?.code).toBe('AUXILIAR_DE_QUIROFANO');
    expect(validResult.data?.permissions.every((p) => p.canView && !p.canCreate)).toBe(true);
  });

  it('debe prohibir eliminar el rol ADMIN protegido y roles con usuarios asignados', () => {
    const adminDelete = service.deleteRole('role-admin');
    expect(adminDelete.ok).toBe(false);

    const vetDelete = service.deleteRole('role-veterinario');
    expect(vetDelete.ok).toBe(false);
    expect(vetDelete.error).toContain('usuario(s) asignado(s)');
  });

  it('debe permitir eliminar un rol sin usuarios asignados ni protección del sistema', () => {
    const invDelete = service.deleteRole('role-inventario');
    expect(invDelete.ok).toBe(true);
    expect(service.roles().some((r) => r.id === 'role-inventario')).toBe(false);
  });

  it('debe sincronizar dinámicamente assignedUsersCount desde Gestión de Usuarios', () => {
    service.syncAssignedUsers([
      { role: 'ADMIN' },
      { role: 'INVENTARIO' },
      { role: 'INVENTARIO' },
      { role: 'INVENTARIO' }
    ]);

    expect(service.getRoleByCode('ADMIN')?.assignedUsersCount).toBe(1);
    expect(service.getRoleByCode('INVENTARIO')?.assignedUsersCount).toBe(3);
    expect(service.getRoleByCode('VETERINARIO')?.assignedUsersCount).toBe(0);
  });

  it('debe actualizar permisos y recalcular permissionSummaryBullets', () => {
    const inv = service.getRoleByCode('INVENTARIO');
    expect(inv).toBeDefined();

    const updatedPerms = inv!.permissions.map((row) =>
      row.moduleKey === 'billing'
        ? { ...row, canView: true, canCreate: true, canEdit: true, canDeactivate: true }
        : row
    );

    const res = service.updateRolePermissions(inv!.id, updatedPerms);
    expect(res.ok).toBe(true);
    expect(res.data?.permissionSummaryBullets).toContain('Control total en Facturación / Caja');
  });

  it('debe evaluar hasPermission() como fuente única de verdad para ADMIN, VETERINARIO y RECEPCIONISTA', () => {
    expect(service.hasPermission('ADMIN', 'users-roles', 'canDeactivate')).toBe(true);
    expect(service.hasPermission('ADMIN', 'inventory', 'canCreate')).toBe(true);

    // VETERINARIO: Inventario solo consulta (Ver=true, Crear/Editar/Inactivar=false)
    expect(service.hasPermission('VETERINARIO', 'inventory', 'canView')).toBe(true);
    expect(service.hasPermission('VETERINARIO', 'inventory', 'canCreate')).toBe(false);
    expect(service.hasPermission('VETERINARIO', 'inventory', 'canEdit')).toBe(false);
    expect(service.hasPermission('VETERINARIO', 'billing', 'canView')).toBe(false);
    expect(service.hasPermission('VETERINARIO', 'medical-records', 'canCreate')).toBe(true);

    // RECEPCIONISTA: Citas con inactivar, Facturación con crear/editar, Historias Clínicas bloqueado
    expect(service.hasPermission('RECEPCIONISTA', 'appointments', 'canDeactivate')).toBe(true);
    expect(service.hasPermission('RECEPCIONISTA', 'billing', 'canCreate')).toBe(true);
    expect(service.hasPermission('RECEPCIONISTA', 'medical-records', 'canView')).toBe(false);
    expect(service.hasPermission('RECEPCIONISTA', 'inventory', 'canCreate')).toBe(false);
  });
});
