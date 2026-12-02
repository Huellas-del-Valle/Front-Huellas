import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive, Router, NavigationEnd } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { UserRole } from '../../core/models/auth.models';
import { RbacModuleKey, RoleManagementService } from '../../core/services/role-management.service';
import { GuidedTourService } from '../../core/tour/guided-tour.service';
import { TourUserRole } from '../../core/tour/guided-tour.model';
import { GuidedTourOverlayComponent } from '../../core/tour/guided-tour-overlay.component';
import { GlobalSearchService } from '../../core/ui/command-palette/global-search.service';
import { CommandPaletteModalComponent } from '../../core/ui/command-palette/command-palette-modal.component';

export interface NavItem {
  readonly label: string;
  readonly path: string;
  readonly iconName: string;
  readonly moduleKey: RbacModuleKey;
  readonly roles?: readonly UserRole[];
}

export type NavigationItem = NavItem;

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    GuidedTourOverlayComponent,
    CommandPaletteModalComponent
  ],
  templateUrl: './main-layout.component.html',
  styleUrls: ['./main-layout.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MainLayoutComponent implements OnInit, OnDestroy {
  readonly apiUrl = environment.apiUrl;
  readonly authService = inject(AuthService);
  private readonly roleManagementService = inject(RoleManagementService);
  readonly guidedTourService = inject(GuidedTourService);
  readonly globalSearchService = inject(GlobalSearchService);
  private readonly router = inject(Router);

  private routerSub?: Subscription;

  // URL actual reactiva para el breadcrumb dinámico
  readonly currentUrl = signal<string>(this.router.url);

  // Estado del sidebar en escritorio (expandido vs colapsado)
  readonly isCollapsed = signal<boolean>(false);

  // Estado del drawer en móviles
  readonly isMobileOpen = signal<boolean>(false);

  private readonly adminNavItems: readonly NavItem[] = [
    {
      label: 'Roles y Permisos',
      path: '/roles',
      iconName: 'roles',
      moduleKey: 'users-roles',
      roles: ['ADMIN']
    },
    {
      label: 'Gestión de Usuarios',
      path: '/users',
      iconName: 'users',
      moduleKey: 'users-roles',
      roles: ['ADMIN']
    },
    {
      label: 'Clientes',
      path: '/clients',
      iconName: 'heart',
      moduleKey: 'clients-patients',
      roles: ['ADMIN']
    },
    {
      label: 'Mascotas',
      path: '/patients',
      iconName: 'paw',
      moduleKey: 'clients-patients',
      roles: ['ADMIN']
    },
    {
      label: 'Agenda de Citas',
      path: '/appointments',
      iconName: 'clock',
      moduleKey: 'appointments',
      roles: ['ADMIN']
    },
    {
      label: 'Inventario',
      path: '/inventory',
      iconName: 'box',
      moduleKey: 'inventory',
      roles: ['ADMIN']
    },
    {
      label: 'Proveedores',
      path: '/suppliers',
      iconName: 'truck',
      moduleKey: 'inventory',
      roles: ['ADMIN']
    },
    {
      label: 'Caja',
      path: '/billing/cash-register',
      iconName: 'cash',
      moduleKey: 'billing',
      roles: ['ADMIN']
    },
    {
      label: 'Reportes y Auditoría',
      path: '/reports',
      iconName: 'reports',
      moduleKey: 'reports',
      roles: ['ADMIN']
    }
  ];

  private readonly veterinarioNavItems: readonly NavItem[] = [
    {
      label: 'Agenda de Citas',
      path: '/appointments',
      iconName: 'clock',
      moduleKey: 'appointments',
      roles: ['VETERINARIO']
    },
    {
      label: 'Clientes',
      path: '/clients',
      iconName: 'heart',
      moduleKey: 'clients-patients',
      roles: ['VETERINARIO']
    },
    {
      label: 'Mascotas',
      path: '/patients',
      iconName: 'paw',
      moduleKey: 'clients-patients',
      roles: ['VETERINARIO']
    },
    {
      label: 'Historia Clínica',
      path: '/medical-records',
      iconName: 'medical',
      moduleKey: 'medical-records',
      roles: ['VETERINARIO']
    },
    {
      label: 'Vacunación',
      path: '/patients/vaccinations',
      iconName: 'shield',
      moduleKey: 'clients-patients',
      roles: ['VETERINARIO']
    },
    {
      label: 'Inventario (consulta)',
      path: '/inventory',
      iconName: 'box',
      moduleKey: 'inventory',
      roles: ['VETERINARIO']
    }
  ];

  private readonly cajeroNavItems: readonly NavItem[] = [
    {
      label: 'Caja (y Arqueo)',
      path: '/billing/cash-register',
      iconName: 'cash',
      moduleKey: 'billing',
      roles: ['RECEPCIONISTA']
    },
    {
      label: 'Facturación POS',
      path: '/billing',
      iconName: 'receipt',
      moduleKey: 'billing',
      roles: ['RECEPCIONISTA']
    },
    {
      label: 'Cartera de Créditos',
      path: '/billing/credits',
      iconName: 'credit',
      moduleKey: 'billing',
      roles: ['RECEPCIONISTA']
    },
    {
      label: 'Clientes',
      path: '/clients',
      iconName: 'heart',
      moduleKey: 'clients-patients',
      roles: ['RECEPCIONISTA']
    },
    {
      label: 'Mascotas',
      path: '/patients',
      iconName: 'paw',
      moduleKey: 'clients-patients',
      roles: ['RECEPCIONISTA']
    },
    {
      label: 'Agenda de Citas',
      path: '/appointments',
      iconName: 'clock',
      moduleKey: 'appointments',
      roles: ['RECEPCIONISTA']
    }
  ];

  // Módulos filtrados reactivamente en vivo contra la matriz RBAC (RoleManagementService)
  readonly navItems = computed<readonly NavItem[]>(() => {
    const rawRole = this.authService.getUserRole() || this.authService.role();
    let baseItems: readonly NavItem[];

    if (rawRole === 'VETERINARIO') {
      baseItems = this.veterinarioNavItems;
    } else if (rawRole === 'RECEPCIONISTA' || (rawRole as string) === 'CAJERO') {
      baseItems = this.cajeroNavItems;
    } else if (rawRole === 'ADMIN') {
      baseItems = this.adminNavItems;
    } else {
      // Roles personalizados: evalúa sobre el catálogo completo
      baseItems = this.adminNavItems;
    }

    return baseItems.filter((item) =>
      this.roleManagementService.hasPermission(rawRole, item.moduleKey, 'canView')
    );
  });

  // Breadcrumb dinámico con el nombre de la sección actual
  readonly currentBreadcrumb = computed<string>(() => {
    const url = this.currentUrl();
    if (url.includes('/users')) return 'Gestión de Usuarios';
    if (url.includes('/roles')) return 'Roles y Permisos';
    if (url.includes('/clients')) return 'Clientes';
    if (url.includes('/patients/vaccinations')) return 'Vacunación';
    if (url.includes('/patients') || url.includes('/pets')) return 'Mascotas';
    if (url.includes('/appointments')) return 'Agenda de Citas';
    if (url.includes('/medical-records')) return 'Historia Clínica';
    if (url.includes('/billing/cash-register') || url.includes('/cash')) return 'Caja y Arqueo';
    if (url.includes('/billing/credits')) return 'Cartera de Créditos';
    if (url.includes('/billing')) return 'Facturación POS';
    if (url.includes('/inventory')) return 'Inventario';
    if (url.includes('/suppliers')) return 'Proveedores';
    if (url.includes('/reports')) return 'Reportes y Auditoría';
    
    // Si coincide con alguna etiqueta del menú actual
    const matchingItem = this.navItems().find((item) => url.startsWith(item.path));
    if (matchingItem) {
      return matchingItem.label;
    }
    return 'Panel de Gestión';
  });

  ngOnInit(): void {
    // Escuchar cambios de ruta para mantener el breadcrumb sincronizado
    this.routerSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.currentUrl.set(event.urlAfterRedirects || event.url);
      });

    // Auto-iniciar el tutorial la primera vez que ingresa el rol si no se ha visto
    const role = this.getTourRole();
    this.guidedTourService.checkAutoStart(role);
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
  }

  toggleSidebarCollapse(): void {
    this.isCollapsed.update((val) => !val);
  }

  toggleMobileMenu(): void {
    this.isMobileOpen.update((val) => !val);
  }

  closeMobileMenu(): void {
    this.isMobileOpen.set(false);
  }

  openTour(): void {
    this.guidedTourService.openTourLauncher(this.getTourRole());
  }

  logout(): void {
    this.authService.clearSession();
    void this.router.navigate(['/login']);
  }

  private getTourRole(): TourUserRole {
    const rawRole = this.authService.getUserRole() || this.authService.role();
    if (rawRole === 'VETERINARIO') return 'VETERINARIO';
    if (rawRole === 'RECEPCIONISTA' || (rawRole as string) === 'CAJERO') return 'RECEPCIONISTA';
    return 'ADMIN';
  }
}
