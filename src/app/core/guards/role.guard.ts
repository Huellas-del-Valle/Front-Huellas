import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/auth.models';
import { RbacModuleKey, RbacPermissionAction, RoleManagementService } from '../services/role-management.service';

/**
 * Functional Guard que valida la autorización por roles y matriz RBAC en vivo.
 * Bloquea la navegación indebida incluso ante manipulación manual directa de URLs en el navegador.
 */
export const roleGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const roleManagementService = inject(RoleManagementService);
  const router = inject(Router);

  // Si el usuario no tiene sesión activa, redirige a login
  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url }
    });
  }

  const requiredModule = route.data?.['module'] as RbacModuleKey | undefined;
  if (requiredModule) {
    const requiredAction = (route.data?.['action'] as RbacPermissionAction | undefined) ?? 'canView';
    const currentRole = authService.getUserRole() || authService.role();
    if (roleManagementService.hasPermission(currentRole, requiredModule, requiredAction)) {
      return true;
    }
    return router.createUrlTree(['/access-denied']);
  }

  // Fallback compatible: extrae los roles configurados en la ruta si no especifica moduleKey
  const expectedRoles = (
    route.data?.['roles'] ??
    (route.data?.['role'] ? [route.data['role']] : [])
  ) as UserRole[];

  // Si la ruta no especifica restricciones de rol ni módulo, se permite el acceso al usuario autenticado
  if (!expectedRoles || expectedRoles.length === 0) {
    return true;
  }

  // Valida si el rol del usuario está dentro de los permitidos
  if (authService.hasRole(expectedRoles)) {
    return true;
  }

  // Si no cuenta con el rol requerido, bloquea y redirige a pantalla de acceso denegado
  return router.createUrlTree(['/access-denied']);
};
