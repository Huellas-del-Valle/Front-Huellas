import { Injectable, inject, signal } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { UserRole } from '../../models/auth.models';
import {
  RbacModuleKey,
  RbacPermissionAction,
  RoleManagementService
} from '../../services/role-management.service';
import { INITIAL_MOCK_CLIENTS } from '../../../features/clients/models/client.model';

export type SearchResultCategory = 'MODULE' | 'CLIENT' | 'PET';

export interface GlobalSearchResult {
  readonly id: string;
  readonly category: SearchResultCategory;
  readonly title: string;
  readonly subtitle: string;
  readonly badge: string;
  readonly route: string;
  readonly moduleKey?: RbacModuleKey;
  readonly action?: RbacPermissionAction;
  readonly roles?: readonly UserRole[];
}

const SYSTEM_MODULES: readonly GlobalSearchResult[] = [
  {
    id: 'mod-users',
    category: 'MODULE',
    title: 'Gestión de Usuarios',
    subtitle: 'Cuentas de empleados, credenciales y activación',
    badge: 'Módulo',
    route: '/users',
    moduleKey: 'users-roles',
    roles: ['ADMIN']
  },
  {
    id: 'mod-roles',
    category: 'MODULE',
    title: 'Roles y Permisos',
    subtitle: 'Control de acceso RBAC y descripción de cargos',
    badge: 'Módulo',
    route: '/roles',
    moduleKey: 'users-roles',
    roles: ['ADMIN']
  },
  {
    id: 'mod-clients',
    category: 'MODULE',
    title: 'Clientes',
    subtitle: 'Directorio de propietarios y datos de contacto',
    badge: 'Módulo',
    route: '/clients',
    moduleKey: 'clients-patients',
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  },
  {
    id: 'mod-patients',
    category: 'MODULE',
    title: 'Mascotas',
    subtitle: 'Pacientes registrados, fichas y vacunación',
    badge: 'Módulo',
    route: '/patients',
    moduleKey: 'clients-patients',
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  },
  {
    id: 'mod-appointments',
    category: 'MODULE',
    title: 'Agenda de Citas',
    subtitle: 'Calendario clínico y programación de consultas',
    badge: 'Módulo',
    route: '/appointments',
    moduleKey: 'appointments',
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  },
  {
    id: 'mod-inventory',
    category: 'MODULE',
    title: 'Inventario',
    subtitle: 'Medicamentos, insumos, lotes y alertas de stock',
    badge: 'Módulo',
    route: '/inventory',
    moduleKey: 'inventory',
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  },
  {
    id: 'mod-suppliers',
    category: 'MODULE',
    title: 'Proveedores',
    subtitle: 'Directorio de distribuidores y suministros',
    badge: 'Módulo',
    route: '/suppliers',
    moduleKey: 'inventory',
    action: 'canCreate',
    roles: ['ADMIN']
  },
  {
    id: 'mod-cash',
    category: 'MODULE',
    title: 'Control de Caja',
    subtitle: 'Apertura, movimientos menores y arqueo de turno',
    badge: 'Módulo',
    route: '/billing/cash-register',
    moduleKey: 'billing',
    roles: ['ADMIN', 'RECEPCIONISTA']
  },
  {
    id: 'mod-pos',
    category: 'MODULE',
    title: 'Terminal POS',
    subtitle: 'Facturación de consultas, vacunas y productos',
    badge: 'Módulo',
    route: '/billing',
    moduleKey: 'billing',
    roles: ['ADMIN', 'RECEPCIONISTA']
  },
  {
    id: 'mod-credits',
    category: 'MODULE',
    title: 'Cartera de Créditos',
    subtitle: 'Cuentas por cobrar y registro de abonos',
    badge: 'Módulo',
    route: '/billing/credits',
    moduleKey: 'billing',
    roles: ['ADMIN', 'RECEPCIONISTA']
  },
  {
    id: 'mod-reports',
    category: 'MODULE',
    title: 'Reportes y Auditoría',
    subtitle: 'Analítica gerencial, ingresos y bitácora del sistema',
    badge: 'Módulo',
    route: '/reports',
    moduleKey: 'reports',
    roles: ['ADMIN']
  }
];

@Injectable({
  providedIn: 'root'
})
export class GlobalSearchService {
  private readonly authService = inject(AuthService);
  private readonly roleManagementService = inject(RoleManagementService);

  readonly isOpen = signal<boolean>(false);
  readonly query = signal<string>('');

  open(): void {
    this.query.set('');
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
    this.query.set('');
  }

  toggle(): void {
    if (this.isOpen()) {
      this.close();
    } else {
      this.open();
    }
  }

  search(term: string, explicitRole?: UserRole | null): readonly GlobalSearchResult[] {
    const activeRole = explicitRole ?? this.authService.getUserRole() ?? this.authService.role() ?? 'ADMIN';
    const q = term.trim().toLowerCase();

    const allowedModules = SYSTEM_MODULES.filter((mod) => {
      if (mod.moduleKey) {
        return this.roleManagementService.hasPermission(
          activeRole,
          mod.moduleKey,
          mod.action ?? 'canView'
        );
      }
      return !mod.roles || mod.roles.includes(activeRole);
    });

    const matchingModules = allowedModules.filter(
      (mod) =>
        !q ||
        mod.title.toLowerCase().includes(q) ||
        mod.subtitle.toLowerCase().includes(q)
    );

    const clientAndPetMatches: GlobalSearchResult[] = [];

    for (const client of INITIAL_MOCK_CLIENTS) {
      const clientMatches =
        !q ||
        client.fullName.toLowerCase().includes(q) ||
        client.identification.toLowerCase().includes(q);

      if (clientMatches) {
        clientAndPetMatches.push({
          id: `cli-${client.id}`,
          category: 'CLIENT',
          title: client.fullName,
          subtitle: `Propietario • Tel: ${client.phone}`,
          badge: `C.C. ${client.identification}`,
          route: `/clients/${client.id}`
        });
      }

      for (const pet of client.pets ?? []) {
        const petMatches =
          !q ||
          pet.name.toLowerCase().includes(q) ||
          pet.uniqueCode.toLowerCase().includes(q) ||
          pet.breed.toLowerCase().includes(q) ||
          client.fullName.toLowerCase().includes(q);

        if (petMatches) {
          clientAndPetMatches.push({
            id: `pet-${pet.id}`,
            category: 'PET',
            title: pet.name,
            subtitle: `Propietario: ${client.fullName} • ${pet.breed}`,
            badge: pet.species,
            route: `/patients/${pet.id}`
          });
        }
      }
    }

    if (!q) {
      return [...matchingModules.slice(0, 6), ...clientAndPetMatches.slice(0, 4)];
    }

    return [...matchingModules, ...clientAndPetMatches].slice(0, 12);
  }
}
