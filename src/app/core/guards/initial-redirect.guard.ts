import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Redirige dinámicamente la ruta inicial del sistema según el rol del usuario autenticado:
 * - ADMIN -> /users (Gestión de Usuarios)
 * - VETERINARIO -> /appointments (Agenda de Citas)
 * - RECEPCIONISTA / CAJERO -> /billing/cash-register (Caja)
 */
export const initialRedirectGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const role = authService.getUserRole() || authService.role();

  if (role === 'VETERINARIO') {
    return router.createUrlTree(['/appointments']);
  }
  if (role === 'RECEPCIONISTA' || (role as string) === 'CAJERO') {
    return router.createUrlTree(['/billing/cash-register']);
  }
  return router.createUrlTree(['/users']);
};
