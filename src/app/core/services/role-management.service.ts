import { Injectable, computed, signal } from '@angular/core';
import { RoleIconKey } from '../constants/role-icons.constant';

export type RbacModuleKey =
  | 'medical-records'
  | 'appointments'
  | 'billing'
  | 'inventory'
  | 'users-roles'
  | 'clients-patients'
  | 'reports';

export type RbacPermissionAction = 'canView' | 'canCreate' | 'canEdit' | 'canDeactivate';

export interface ModulePermissionRow {
  readonly moduleKey: RbacModuleKey;
  readonly moduleName: string;
  readonly description: string;
  readonly canView: boolean;
  readonly canCreate: boolean;
  readonly canEdit: boolean;
  readonly canDeactivate: boolean;
}

export interface SystemRole {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly jobDescription: string;
  readonly iconKey: RoleIconKey;
  readonly isSystemDefault: boolean;
  readonly assignedUsersCount: number;
  readonly permissions: readonly ModulePermissionRow[];
  readonly permissionSummaryBullets: readonly string[];
  readonly updatedAt: string;
}

export type RoleTemplateType = 'empty' | 'readonly' | 'clone';

export interface CreateRolePayload {
  readonly name: string;
  readonly jobDescription: string;
  readonly iconKey: RoleIconKey;
  readonly templateType: RoleTemplateType;
  readonly cloneFromRoleId?: string;
}

export interface UpdateRolePayload {
  readonly name: string;
  readonly jobDescription: string;
  readonly iconKey: RoleIconKey;
}

export interface RoleActionResult<T = SystemRole> {
  readonly ok: boolean;
  readonly data?: T;
  readonly error?: string;
}

interface ModuleCatalogItem {
  readonly moduleKey: RbacModuleKey;
  readonly moduleName: string;
  readonly description: string;
}

const STORAGE_KEY = 'huellas_rbac_roles_v1';

export const RBAC_MODULES_CATALOG: readonly ModuleCatalogItem[] = [
  {
    moduleKey: 'medical-records',
    moduleName: 'Historias Clínicas',
    description: 'Consultas médicas, diagnósticos, fórmulas y anexos clínicos.'
  },
  {
    moduleKey: 'appointments',
    moduleName: 'Citas',
    description: 'Agenda clínica, programación, confirmación y reprogramación.'
  },
  {
    moduleKey: 'billing',
    moduleName: 'Facturación / Caja',
    description: 'Terminal POS, apertura/cierre de caja y cartera de créditos.'
  },
  {
    moduleKey: 'inventory',
    moduleName: 'Inventario',
    description: 'Productos, lotes, movimientos de stock y proveedores.'
  },
  {
    moduleKey: 'users-roles',
    moduleName: 'Usuarios y Roles',
    description: 'Gestión de colaboradores, credenciales y matriz de permisos RBAC.'
  },
  {
    moduleKey: 'clients-patients',
    moduleName: 'Clientes y Mascotas',
    description: 'Registro de propietarios, pacientes y carnés de vacunación.'
  },
  {
    moduleKey: 'reports',
    moduleName: 'Reportes y Auditoría',
    description: 'Indicadores financieros, analítica operativa y bitácora de eventos.'
  }
];

function buildPermissionsMatrix(
  overrides: Partial<Record<RbacModuleKey, Partial<Omit<ModulePermissionRow, 'moduleKey' | 'moduleName' | 'description'>>>>
): readonly ModulePermissionRow[] {
  return RBAC_MODULES_CATALOG.map((mod) => {
    const flags = overrides[mod.moduleKey];
    return {
      moduleKey: mod.moduleKey,
      moduleName: mod.moduleName,
      description: mod.description,
      canView: flags?.canView ?? false,
      canCreate: flags?.canCreate ?? false,
      canEdit: flags?.canEdit ?? false,
      canDeactivate: flags?.canDeactivate ?? false
    };
  });
}

export function derivePermissionBullets(
  permissions: readonly ModulePermissionRow[]
): readonly string[] {
  const bullets: string[] = [];

  for (const row of permissions) {
    const actions: string[] = [];
    if (row.canView) actions.push('Ver');
    if (row.canCreate) actions.push('Crear');
    if (row.canEdit) actions.push('Editar');
    if (row.canDeactivate) actions.push('Inactivar');

    if (actions.length === 4) {
      bullets.push(`Control total en ${row.moduleName}`);
    } else if (actions.length > 0) {
      bullets.push(`${row.moduleName}: ${actions.join(', ')}`);
    }
  }

  if (bullets.length === 0) {
    return ['Sin permisos operativos asignados'];
  }

  return bullets.slice(0, 4);
}

function createInitialRoles(): readonly SystemRole[] {
  const now = '2026-03-01T08:00:00.000Z';

  const adminPerms = buildPermissionsMatrix({
    'medical-records': { canView: true, canCreate: true, canEdit: true, canDeactivate: true },
    appointments: { canView: true, canCreate: true, canEdit: true, canDeactivate: true },
    billing: { canView: true, canCreate: true, canEdit: true, canDeactivate: true },
    inventory: { canView: true, canCreate: true, canEdit: true, canDeactivate: true },
    'users-roles': { canView: true, canCreate: true, canEdit: true, canDeactivate: true },
    'clients-patients': { canView: true, canCreate: true, canEdit: true, canDeactivate: true },
    reports: { canView: true, canCreate: true, canEdit: true, canDeactivate: true }
  });

  const vetPerms = buildPermissionsMatrix({
    'medical-records': { canView: true, canCreate: true, canEdit: true, canDeactivate: false },
    appointments: { canView: true, canCreate: true, canEdit: true, canDeactivate: false },
    inventory: { canView: true, canCreate: false, canEdit: false, canDeactivate: false },
    'clients-patients': { canView: true, canCreate: true, canEdit: true, canDeactivate: false }
  });

  const recPerms = buildPermissionsMatrix({
    appointments: { canView: true, canCreate: true, canEdit: true, canDeactivate: true },
    billing: { canView: true, canCreate: true, canEdit: true, canDeactivate: false },
    inventory: { canView: true, canCreate: false, canEdit: false, canDeactivate: false },
    'clients-patients': { canView: true, canCreate: true, canEdit: true, canDeactivate: false }
  });

  const invPerms = buildPermissionsMatrix({
    inventory: { canView: true, canCreate: true, canEdit: true, canDeactivate: true },
    reports: { canView: true, canCreate: false, canEdit: false, canDeactivate: false }
  });

  return [
    {
      id: 'role-admin',
      code: 'ADMIN',
      name: 'Administrador del Sistema',
      jobDescription:
        'Control total de la plataforma: gestión de usuarios y roles, configuración del sistema, auditoría y reportes globales.',
      iconKey: 'shield',
      isSystemDefault: true,
      assignedUsersCount: 1,
      permissions: adminPerms,
      permissionSummaryBullets: derivePermissionBullets(adminPerms),
      updatedAt: now
    },
    {
      id: 'role-veterinario',
      code: 'VETERINARIO',
      name: 'Médico Veterinario',
      jobDescription:
        'Gestión asistencial y clínica: consulta veterinaria, historias clínicas de pacientes, planes de vacunación, prescripción médica y agenda de citas.',
      iconKey: 'stethoscope',
      isSystemDefault: false,
      assignedUsersCount: 2,
      permissions: vetPerms,
      permissionSummaryBullets: derivePermissionBullets(vetPerms),
      updatedAt: now
    },
    {
      id: 'role-recepcionista',
      code: 'RECEPCIONISTA',
      name: 'Recepción y Caja',
      jobDescription:
        'Operación diaria y atención al cliente: admisión de mascotas y propietarios, agendamiento de citas, facturación en caja POS y venta de productos.',
      iconKey: 'cash-register',
      isSystemDefault: false,
      assignedUsersCount: 2,
      permissions: recPerms,
      permissionSummaryBullets: derivePermissionBullets(recPerms),
      updatedAt: now
    },
    {
      id: 'role-inventario',
      code: 'INVENTARIO',
      name: 'Encargado de Inventario',
      jobDescription:
        'Administración integral de bodega veterinaria, control de lotes, fechas de vencimiento, alertas de stock mínimo y relación con proveedores.',
      iconKey: 'boxes',
      isSystemDefault: false,
      assignedUsersCount: 0,
      permissions: invPerms,
      permissionSummaryBullets: derivePermissionBullets(invPerms),
      updatedAt: now
    }
  ];
}

@Injectable({
  providedIn: 'root'
})
export class RoleManagementService {
  private readonly _roles = signal<readonly SystemRole[]>(this.loadInitialRoles());
  private readonly _selectedRoleId = signal<string>(this._roles()[0]?.id ?? 'role-admin');

  readonly roles = this._roles.asReadonly();
  readonly selectedRoleId = this._selectedRoleId.asReadonly();

  readonly selectedRole = computed<SystemRole | null>(() => {
    const currentId = this._selectedRoleId();
    const list = this._roles();
    return list.find((r) => r.id === currentId) ?? list[0] ?? null;
  });

  selectRole(roleId: string): void {
    if (this._roles().some((r) => r.id === roleId)) {
      this._selectedRoleId.set(roleId);
    }
  }

  getRoleByCode(code: string): SystemRole | undefined {
    const normalized = code.trim().toUpperCase();
    return this._roles().find((r) => r.code.toUpperCase() === normalized);
  }

  /**
   * Fuente única de verdad RBAC: consulta en vivo si un rol tiene permiso
   * para ejecutar una acción sobre un módulo específico.
   */
  hasPermission(
    roleCode: string | null | undefined,
    moduleKey: RbacModuleKey,
    action: RbacPermissionAction
  ): boolean {
    if (!roleCode) {
      return false;
    }

    const normalized = roleCode.trim().toUpperCase();
    if (normalized === 'ADMIN') {
      return true;
    }

    const lookupCode = normalized === 'CAJERO' ? 'RECEPCIONISTA' : normalized;
    const role = this.getRoleByCode(lookupCode);
    if (!role) {
      return false;
    }

    const permissionRow = role.permissions.find((p) => p.moduleKey === moduleKey);
    return Boolean(permissionRow?.[action]);
  }

  /**
   * Sincroniza el conteo en vivo de usuarios asignados a cada rol desde Gestión de Usuarios.
   */
  syncAssignedUsers(users: readonly { readonly role: string }[]): void {
    const counts = new Map<string, number>();
    for (const user of users) {
      const code = user.role.trim().toUpperCase();
      counts.set(code, (counts.get(code) ?? 0) + 1);
    }

    const updated = this._roles().map((role) => ({
      ...role,
      assignedUsersCount: counts.get(role.code.toUpperCase()) ?? 0
    }));

    this._roles.set(updated);
    this.persistRoles(updated);
  }

  createRole(payload: CreateRolePayload): RoleActionResult {
    const trimmedName = payload.name.trim();
    const trimmedDesc = payload.jobDescription.trim();

    const validationError = this.validateRoleFields(trimmedName, trimmedDesc);
    if (validationError) {
      return { ok: false, error: validationError };
    }

    const duplicate = this._roles().some(
      (r) => r.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      return { ok: false, error: `Ya existe un rol registrado con el nombre "${trimmedName}".` };
    }

    const code = this.generateUniqueCode(trimmedName);
    const permissions = this.buildPermissionsFromTemplate(
      payload.templateType,
      payload.cloneFromRoleId
    );
    const now = new Date().toISOString();

    const newRole: SystemRole = {
      id: `role-${Date.now()}`,
      code,
      name: trimmedName,
      jobDescription: trimmedDesc,
      iconKey: payload.iconKey,
      isSystemDefault: false,
      assignedUsersCount: 0,
      permissions,
      permissionSummaryBullets: derivePermissionBullets(permissions),
      updatedAt: now
    };

    const nextRoles = [...this._roles(), newRole];
    this._roles.set(nextRoles);
    this._selectedRoleId.set(newRole.id);
    this.persistRoles(nextRoles);

    return { ok: true, data: newRole };
  }

  updateRole(id: string, payload: UpdateRolePayload): RoleActionResult {
    const existing = this._roles().find((r) => r.id === id);
    if (!existing) {
      return { ok: false, error: 'El rol especificado no existe.' };
    }

    const trimmedName = payload.name.trim();
    const trimmedDesc = payload.jobDescription.trim();

    const validationError = this.validateRoleFields(trimmedName, trimmedDesc);
    if (validationError) {
      return { ok: false, error: validationError };
    }

    const duplicate = this._roles().some(
      (r) => r.id !== id && r.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      return { ok: false, error: `Ya existe otro rol con el nombre "${trimmedName}".` };
    }

    const updatedRole: SystemRole = {
      ...existing,
      name: trimmedName,
      jobDescription: trimmedDesc,
      iconKey: payload.iconKey,
      updatedAt: new Date().toISOString()
    };

    const nextRoles = this._roles().map((r) => (r.id === id ? updatedRole : r));
    this._roles.set(nextRoles);
    this.persistRoles(nextRoles);

    return { ok: true, data: updatedRole };
  }

  updateRolePermissions(
    id: string,
    permissions: readonly ModulePermissionRow[]
  ): RoleActionResult {
    const existing = this._roles().find((r) => r.id === id);
    if (!existing) {
      return { ok: false, error: 'El rol especificado no existe.' };
    }

    const updatedRole: SystemRole = {
      ...existing,
      permissions: permissions.map((row) => ({ ...row })),
      permissionSummaryBullets: derivePermissionBullets(permissions),
      updatedAt: new Date().toISOString()
    };

    const nextRoles = this._roles().map((r) => (r.id === id ? updatedRole : r));
    this._roles.set(nextRoles);
    this.persistRoles(nextRoles);

    return { ok: true, data: updatedRole };
  }

  deleteRole(id: string): RoleActionResult<void> {
    const target = this._roles().find((r) => r.id === id);
    if (!target) {
      return { ok: false, error: 'El rol seleccionado no fue encontrado.' };
    }

    if (target.isSystemDefault || target.code === 'ADMIN') {
      return {
        ok: false,
        error: 'El rol Administrador del Sistema es protegido y no puede ser eliminado.'
      };
    }

    if (target.assignedUsersCount > 0) {
      return {
        ok: false,
        error: `No se puede eliminar este rol porque tiene ${target.assignedUsersCount} usuario(s) asignado(s). Reasígnalos primero en Gestión de Usuarios.`
      };
    }

    const nextRoles = this._roles().filter((r) => r.id !== id);
    this._roles.set(nextRoles);

    if (this._selectedRoleId() === id) {
      this._selectedRoleId.set(nextRoles[0]?.id ?? '');
    }

    this.persistRoles(nextRoles);
    return { ok: true };
  }

  resetToDefaults(): void {
    const defaults = createInitialRoles();
    this._roles.set(defaults);
    this._selectedRoleId.set(defaults[0].id);
    this.persistRoles(defaults);
  }

  private validateRoleFields(name: string, jobDescription: string): string | null {
    if (name.length < 3) {
      return 'El nombre del rol debe tener al menos 3 caracteres.';
    }
    if (jobDescription.length < 10) {
      return 'La descripción del puesto es obligatoria y debe tener al menos 10 caracteres.';
    }
    return null;
  }

  private generateUniqueCode(name: string): string {
    const base = name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'ROL';

    let candidate = base;
    let suffix = 2;
    while (this._roles().some((r) => r.code.toUpperCase() === candidate)) {
      candidate = `${base}_${suffix}`;
      suffix++;
    }
    return candidate;
  }

  private buildPermissionsFromTemplate(
    templateType: RoleTemplateType,
    cloneFromRoleId?: string
  ): readonly ModulePermissionRow[] {
    if (templateType === 'readonly') {
      return RBAC_MODULES_CATALOG.map((mod) => ({
        moduleKey: mod.moduleKey,
        moduleName: mod.moduleName,
        description: mod.description,
        canView: true,
        canCreate: false,
        canEdit: false,
        canDeactivate: false
      }));
    }

    if (templateType === 'clone' && cloneFromRoleId) {
      const source = this._roles().find((r) => r.id === cloneFromRoleId);
      if (source) {
        return source.permissions.map((row) => ({ ...row }));
      }
    }

    return buildPermissionsMatrix({});
  }

  private loadInitialRoles(): readonly SystemRole[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SystemRole[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback seguro si localStorage no está disponible o contiene JSON inválido
    }
    const defaults = createInitialRoles();
    this.persistRoles(defaults);
    return defaults;
  }

  private persistRoles(roles: readonly SystemRole[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(roles));
    } catch {
      // Ignorar errores de cuota/entorno sin localStorage
    }
  }
}
