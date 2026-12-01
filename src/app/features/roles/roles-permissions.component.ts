import {
  Component,
  ChangeDetectionStrategy,
  computed,
  effect,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  ModulePermissionRow,
  RoleManagementService,
  RoleTemplateType,
  SystemRole
} from '../../core/services/role-management.service';
import {
  ROLE_ICONS_CATALOG,
  RoleIconKey
} from '../../core/constants/role-icons.constant';
import { RoleIconComponent } from '../../shared/components/role-icon/role-icon.component';

type PermissionActionKey = 'canView' | 'canCreate' | 'canEdit' | 'canDeactivate';

@Component({
  selector: 'app-roles-permissions',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RoleIconComponent],
  templateUrl: './roles-permissions.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RolesPermissionsComponent {
  private readonly fb = inject(FormBuilder);
  readonly roleService = inject(RoleManagementService);

  readonly iconsCatalog = ROLE_ICONS_CATALOG;

  // Búsqueda y acordeón en columna izquierda
  readonly searchTerm = signal<string>('');
  readonly expandedRoleId = signal<string | null>(null);

  // Estado editable local de la matriz del rol seleccionado
  readonly isMatrixEditing = signal<boolean>(false);
  readonly draftPermissions = signal<readonly ModulePermissionRow[]>([]);
  readonly hasUnsavedChanges = signal<boolean>(false);

  // Feedback / Alertas
  readonly feedbackMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  // Modal Crear / Editar Rol
  readonly isRoleModalOpen = signal<boolean>(false);
  readonly editingRole = signal<SystemRole | null>(null);
  readonly modalError = signal<string | null>(null);

  // Modal de confirmación de eliminación
  readonly rolePendingDelete = signal<SystemRole | null>(null);

  readonly roleForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    jobDescription: ['', [Validators.required, Validators.minLength(10)]],
    iconKey: ['shield' as RoleIconKey, [Validators.required]],
    templateType: ['empty' as RoleTemplateType],
    cloneFromRoleId: ['role-veterinario']
  });

  readonly filteredRoles = computed<readonly SystemRole[]>(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const list = this.roleService.roles();
    if (!query) {
      return list;
    }
    return list.filter(
      (role) =>
        role.name.toLowerCase().includes(query) ||
        role.code.toLowerCase().includes(query)
    );
  });

  readonly selectedRole = this.roleService.selectedRole;

  readonly totalModulesCount = computed(() => this.draftPermissions().length);

  readonly enabledModulesCount = computed(() =>
    this.draftPermissions().filter(
      (row) => row.canView || row.canCreate || row.canEdit || row.canDeactivate
    ).length
  );

  readonly totalPermissionsCount = computed(() => this.draftPermissions().length * 4);

  readonly activePermissionsCount = computed(() =>
    this.draftPermissions().reduce((acc, row) => {
      return (
        acc +
        (row.canView ? 1 : 0) +
        (row.canCreate ? 1 : 0) +
        (row.canEdit ? 1 : 0) +
        (row.canDeactivate ? 1 : 0)
      );
    }, 0)
  );

  readonly hasFullAccess = computed(
    () =>
      this.totalPermissionsCount() > 0 &&
      this.activePermissionsCount() === this.totalPermissionsCount()
  );

  readonly jobDescriptionLength = computed(
    () => this.roleForm.controls.jobDescription.value.trim().length
  );

  constructor() {
    effect(() => {
      const role = this.selectedRole();
      if (role) {
        this.draftPermissions.set(role.permissions.map((row) => ({ ...row })));
        this.hasUnsavedChanges.set(false);
      }
    });
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.searchTerm.set(target?.value ?? '');
  }

  selectRole(role: SystemRole): void {
    this.roleService.selectRole(role.id);
    this.isMatrixEditing.set(false);
    this.draftPermissions.set(role.permissions.map((row) => ({ ...row })));
    this.hasUnsavedChanges.set(false);
    this.errorMessage.set(null);
    this.feedbackMessage.set(null);
  }

  enableMatrixEditing(): void {
    this.isMatrixEditing.set(true);
    this.feedbackMessage.set(null);
    this.errorMessage.set(null);
  }

  cancelMatrixEditing(): void {
    const active = this.selectedRole();
    if (active) {
      this.draftPermissions.set(active.permissions.map((row) => ({ ...row })));
    }
    this.hasUnsavedChanges.set(false);
    this.isMatrixEditing.set(false);
  }

  isPermissionLocked(moduleKey: string): boolean {
    const active = this.selectedRole();
    return Boolean(active?.isSystemDefault && moduleKey === 'users-roles');
  }

  toggleAccordion(event: Event, roleId: string): void {
    event.stopPropagation();
    this.expandedRoleId.update((current) => (current === roleId ? null : roleId));
  }

  togglePermission(moduleKey: string, action: PermissionActionKey): void {
    if (!this.isMatrixEditing() || this.isPermissionLocked(moduleKey)) {
      return;
    }
    this.draftPermissions.update((rows) =>
      rows.map((row) =>
        row.moduleKey === moduleKey ? { ...row, [action]: !row[action] } : row
      )
    );
    this.hasUnsavedChanges.set(true);
    this.feedbackMessage.set(null);
  }

  toggleAllPermissions(): void {
    if (!this.isMatrixEditing()) {
      return;
    }
    const targetValue = !this.hasFullAccess();
    this.draftPermissions.update((rows) =>
      rows.map((row) => {
        if (this.isPermissionLocked(row.moduleKey)) {
          return row;
        }
        return {
          ...row,
          canView: targetValue,
          canCreate: targetValue,
          canEdit: targetValue,
          canDeactivate: targetValue
        };
      })
    );
    this.hasUnsavedChanges.set(true);
    this.feedbackMessage.set(null);
  }

  savePermissions(): void {
    const active = this.selectedRole();
    if (!active || !this.isMatrixEditing()) return;

    const result = this.roleService.updateRolePermissions(
      active.id,
      this.draftPermissions()
    );

    if (!result.ok) {
      this.errorMessage.set(result.error ?? 'No fue posible guardar los permisos.');
      return;
    }

    this.hasUnsavedChanges.set(false);
    this.isMatrixEditing.set(false);
    this.errorMessage.set(null);
    this.feedbackMessage.set(
      `Permisos del rol "${active.name}" actualizados correctamente. Aplicados a ${active.assignedUsersCount} usuario(s).`
    );
  }

  openCreateRoleModal(): void {
    this.editingRole.set(null);
    this.modalError.set(null);
    const firstRoleId = this.roleService.roles()[0]?.id ?? 'role-admin';
    this.roleForm.reset({
      name: '',
      jobDescription: '',
      iconKey: 'shield',
      templateType: 'empty',
      cloneFromRoleId: firstRoleId
    });
    this.isRoleModalOpen.set(true);
  }

  openEditRoleModal(event: Event, role: SystemRole): void {
    event.stopPropagation();
    this.editingRole.set(role);
    this.modalError.set(null);
    this.roleForm.reset({
      name: role.name,
      jobDescription: role.jobDescription,
      iconKey: role.iconKey,
      templateType: 'empty',
      cloneFromRoleId: role.id
    });
    this.isRoleModalOpen.set(true);
  }

  closeRoleModal(): void {
    this.isRoleModalOpen.set(false);
    this.editingRole.set(null);
    this.modalError.set(null);
  }

  selectIcon(iconKey: RoleIconKey): void {
    this.roleForm.controls.iconKey.setValue(iconKey);
    this.roleForm.controls.iconKey.markAsDirty();
  }

  submitRoleModal(): void {
    this.modalError.set(null);
    if (this.roleForm.invalid) {
      this.roleForm.markAllAsTouched();
      return;
    }

    const values = this.roleForm.getRawValue();
    const editing = this.editingRole();

    if (editing) {
      const result = this.roleService.updateRole(editing.id, {
        name: values.name,
        jobDescription: values.jobDescription,
        iconKey: values.iconKey
      });

      if (!result.ok) {
        this.modalError.set(result.error ?? 'No se pudo actualizar el rol.');
        return;
      }

      this.feedbackMessage.set(`Rol "${result.data?.name}" actualizado correctamente.`);
      this.closeRoleModal();
      return;
    }

    const result = this.roleService.createRole({
      name: values.name,
      jobDescription: values.jobDescription,
      iconKey: values.iconKey,
      templateType: values.templateType,
      cloneFromRoleId: values.cloneFromRoleId
    });

    if (!result.ok) {
      this.modalError.set(result.error ?? 'No se pudo crear el rol.');
      return;
    }

    this.feedbackMessage.set(`Rol "${result.data?.name}" creado exitosamente.`);
    this.closeRoleModal();
  }

  requestDeleteRole(event: Event, role: SystemRole): void {
    event.stopPropagation();
    this.errorMessage.set(null);
    this.feedbackMessage.set(null);

    if (role.isSystemDefault || role.code === 'ADMIN') {
      this.errorMessage.set(
        'El rol Administrador del Sistema es protegido y no puede ser eliminado.'
      );
      return;
    }

    if (role.assignedUsersCount > 0) {
      this.errorMessage.set(
        `No se puede eliminar este rol porque tiene ${role.assignedUsersCount} usuario(s) asignado(s). Reasígnalos primero en Gestión de Usuarios.`
      );
      return;
    }

    this.rolePendingDelete.set(role);
  }

  cancelDeleteRole(): void {
    this.rolePendingDelete.set(null);
  }

  confirmDeleteRole(): void {
    const target = this.rolePendingDelete();
    if (!target) return;

    const result = this.roleService.deleteRole(target.id);
    this.rolePendingDelete.set(null);

    if (!result.ok) {
      this.errorMessage.set(result.error ?? 'No fue posible eliminar el rol.');
      return;
    }

    this.feedbackMessage.set(`Rol "${target.name}" eliminado correctamente.`);
  }

  dismissFeedback(): void {
    this.feedbackMessage.set(null);
  }

  dismissError(): void {
    this.errorMessage.set(null);
  }

  formatDate(isoString: string): string {
    try {
      return new Intl.DateTimeFormat('es-CO', {
        dateStyle: 'medium',
        timeStyle: 'short'
      }).format(new Date(isoString));
    } catch {
      return isoString;
    }
  }
}
