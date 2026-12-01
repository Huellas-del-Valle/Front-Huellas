import { TourStep } from '../guided-tour.model';

export const ADMIN_MODULE_TOUR_STEPS: readonly TourStep[] = [
  // Módulo 1: Roles y Permisos (/roles)
  {
    id: 'admin-roles-list',
    moduleLabel: 'Roles y Permisos',
    route: '/roles',
    targetSelector: '[data-tour="roles-list-panel"]',
    title: 'Roles Configurados y Acordeón',
    description:
      'Aquí visualizas los cargos operativos del sistema. Haz clic en la flecha de cualquier tarjeta para desplegar su descripción de puesto, editarlo o eliminarlo si no tiene usuarios asignados.',
    placement: 'right',
    roles: ['ADMIN']
  },
  {
    id: 'admin-roles-create',
    moduleLabel: 'Roles y Permisos',
    route: '/roles',
    targetSelector: '[data-tour="roles-create-btn"]',
    title: 'Crear un Nuevo Rol',
    description:
      'Pulsa este botón para abrir el formulario de creación de cargos personalizados.',
    placement: 'bottom',
    requireTargetClick: true,
    roles: ['ADMIN']
  },
  {
    id: 'admin-roles-modal',
    moduleLabel: 'Roles y Permisos',
    route: '/roles',
    targetSelector: '[data-tour="roles-modal-form"]',
    title: 'Ficha de Creación y 18 Íconos',
    description:
      'Define el nombre único, la descripción del puesto (que verás luego al asignar empleados), elige uno de los 18 íconos institucionales y cierra o guarda el modal para continuar.',
    placement: 'right',
    roles: ['ADMIN']
  },
  {
    id: 'admin-roles-matrix',
    moduleLabel: 'Roles y Permisos',
    route: '/roles',
    targetSelector: '[data-tour="roles-matrix-panel"]',
    title: 'Matriz RBAC Protegida',
    description:
      'Por seguridad, los permisos inician en modo solo lectura. Pulsa «Editar Permisos» cuando necesites habilitar o revocar acciones (Ver, Crear, Editar, Inactivar) por módulo.',
    placement: 'left',
    roles: ['ADMIN']
  },

  // Módulo 2: Gestión de Usuarios (/users)
  {
    id: 'admin-users-kpis',
    moduleLabel: 'Gestión de Usuarios',
    route: '/users',
    targetSelector: '[data-tour="users-kpi-cards"]',
    title: 'Resumen de Cuentas del Personal',
    description:
      'Visualiza en tiempo real el total de empleados registrados, cuentas activas e inactivas en la clínica.',
    placement: 'bottom',
    roles: ['ADMIN']
  },
  {
    id: 'admin-users-create',
    moduleLabel: 'Gestión de Usuarios',
    route: '/users',
    targetSelector: '[data-tour="users-create-btn"]',
    title: 'Registrar Nuevo Colaborador',
    description:
      'Haz clic en «Nuevo Empleado» para abrir su ficha de registro institucional.',
    placement: 'bottom',
    requireTargetClick: true,
    roles: ['ADMIN']
  },
  {
    id: 'admin-users-modal',
    moduleLabel: 'Gestión de Usuarios',
    route: '/users',
    targetSelector: '[data-tour="users-modal-form"]',
    title: 'Datos y Asignación de Rol',
    description:
      'Completa los datos personales y selecciona el rol en la lista desplegable; cada rol muestra su descripción de puesto y permisos heredados.',
    placement: 'right',
    roles: ['ADMIN']
  },
  {
    id: 'admin-users-table',
    moduleLabel: 'Gestión de Usuarios',
    route: '/users',
    targetSelector: '[data-tour="users-table-panel"]',
    title: 'Edición y Suspensión Segura',
    description:
      'Filtra colaboradores por rol o estado y usa «Editar» o «Inactivar» para revocar accesos sin perder historial clínico.',
    placement: 'top',
    roles: ['ADMIN']
  },

  // Módulo 3: Reportes y Auditoría (/reports)
  {
    id: 'admin-reports-filters',
    moduleLabel: 'Reportes y Auditoría',
    route: '/reports',
    targetSelector: '[data-tour="reports-filters-panel"]',
    title: 'Filtros Gerenciales y Exportación',
    description:
      'Filtra ingresos y atenciones por rango de fechas o profesional, y exporta los resultados en formato Excel (CSV) o PDF.',
    placement: 'bottom',
    roles: ['ADMIN']
  },
  {
    id: 'admin-reports-tabs',
    moduleLabel: 'Reportes y Auditoría',
    route: '/reports',
    targetSelector: '[data-tour="reports-tabs-bar"]',
    title: 'Dashboard Gerencial y Auditoría',
    description:
      'Alterna entre los gráficos financieros y la bitácora de auditoría para verificar movimientos críticos y cierres de caja.',
    placement: 'bottom',
    roles: ['ADMIN']
  }
];
