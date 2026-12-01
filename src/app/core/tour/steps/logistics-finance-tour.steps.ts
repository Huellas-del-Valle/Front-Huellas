import { TourStep } from '../guided-tour.model';

export const LOGISTICS_FINANCE_TOUR_STEPS: readonly TourStep[] = [
  // Módulo 1: Inventario de Medicamentos e Insumos (/inventory)
  {
    id: 'logistics-inventory-kpis',
    moduleLabel: 'Inventario',
    route: '/inventory',
    targetSelector: '[data-tour="inventory-kpi-cards"]',
    title: 'Alertas Tempranas de Bodega',
    description:
      'Identifica al instante productos en stock mínimo crítico, referencias agotadas y lotes próximos a vencer en menos de 30 días.',
    placement: 'bottom',
    roles: ['ADMIN', 'VETERINARIO']
  },
  {
    id: 'logistics-inventory-create',
    moduleLabel: 'Inventario',
    route: '/inventory',
    targetSelector: '[data-tour="inventory-create-btn"]',
    title: 'Registrar Nuevo Medicamento o Insumo',
    description:
      'Haz clic en «Nuevo Producto» para ingresar un artículo al catálogo con control de lote, fecha de vencimiento y stock mínimo.',
    placement: 'bottom',
    requireTargetClick: true,
    roles: ['ADMIN']
  },
  {
    id: 'logistics-inventory-modal',
    moduleLabel: 'Inventario',
    route: '/inventory',
    targetSelector: '[data-tour="inventory-modal-form"]',
    title: 'Control de Lote y Fecha de Expiración',
    description:
      'Define código SKU, categoría, precio de venta, proveedor asociado y fecha de vencimiento para activar las alertas sanitarias.',
    placement: 'right',
    roles: ['ADMIN']
  },
  {
    id: 'logistics-inventory-export',
    moduleLabel: 'Inventario',
    route: '/inventory',
    targetSelector: '[data-tour="inventory-export-btn"]',
    title: 'Exportación de Inventario',
    description:
      'Descarga el listado actualizado de existencias en Excel (CSV) para auditorías físicas de farmacia.',
    placement: 'bottom',
    roles: ['ADMIN', 'VETERINARIO']
  },

  // Módulo 2: Directorio de Proveedores (/suppliers)
  {
    id: 'logistics-providers-create',
    moduleLabel: 'Proveedores',
    route: '/suppliers',
    targetSelector: '[data-tour="providers-create-btn"]',
    title: 'Registro de Proveedores',
    description:
      'Haz clic en «Nuevo Proveedor» para registrar distribuidores farmacéuticos o de insumos veterinarios.',
    placement: 'bottom',
    requireTargetClick: true,
    roles: ['ADMIN']
  },
  {
    id: 'logistics-providers-modal',
    moduleLabel: 'Proveedores',
    route: '/suppliers',
    targetSelector: '[data-tour="providers-modal-form"]',
    title: 'Datos Tributarios y Contacto',
    description:
      'Registra NIT, razón social, asesor comercial y teléfono de pedidos para vincular compras al inventario.',
    placement: 'right',
    roles: ['ADMIN']
  },

  // Módulo 3: Gestión de Caja y Arqueo Diario (/billing/cash-register)
  {
    id: 'finance-cash-main',
    moduleLabel: 'Caja y Arqueo',
    route: '/billing/cash-register',
    targetSelector: '[data-tour="cash-register-main-panel"]',
    title: 'Control de Apertura y Arqueo de Caja',
    description:
      'Antes de facturar en el POS debes abrir turno registrando el fondo base inicial en efectivo. Al finalizar la jornada, aquí realizas el arqueo por denominaciones.',
    placement: 'bottom',
    roles: ['ADMIN', 'RECEPCIONISTA']
  },
  {
    id: 'finance-cash-nav',
    moduleLabel: 'Caja y Arqueo',
    route: '/billing/cash-register',
    targetSelector: '[data-tour="cash-register-nav-actions"]',
    title: 'Navegación Rápida de Tesorería',
    description:
      'Salta directamente al Terminal Punto de Venta (POS) para cobrar servicios o a la Cartera de Créditos para registrar abonos.',
    placement: 'bottom',
    roles: ['ADMIN', 'RECEPCIONISTA']
  },

  // Módulo 4: Terminal Punto de Venta — POS (/billing)
  {
    id: 'finance-pos-catalog',
    moduleLabel: 'Terminal POS',
    route: '/billing',
    targetSelector: '[data-tour="pos-catalog-panel"]',
    title: 'Selección de Consultas y Productos',
    description:
      'Filtra o busca consultas médicas, vacunas y medicamentos para añadirlos al carrito de facturación.',
    placement: 'right',
    roles: ['ADMIN', 'RECEPCIONISTA']
  },
  {
    id: 'finance-pos-checkout',
    moduleLabel: 'Terminal POS',
    route: '/billing',
    targetSelector: '[data-tour="pos-checkout-panel"]',
    title: 'Pagos Mixtos y Facturación',
    description:
      'Asocia el propietario, elige efectivo, tarjeta, transferencia o crédito, y emite el comprobante de venta.',
    placement: 'left',
    roles: ['ADMIN', 'RECEPCIONISTA']
  },

  // Módulo 5: Cartera de Créditos (/billing/credits)
  {
    id: 'finance-credits-table',
    moduleLabel: 'Cartera de Créditos',
    route: '/billing/credits',
    targetSelector: '[data-tour="credits-table-panel"]',
    title: 'Gestión de Saldos y Abonos Parciales',
    description:
      'Consulta los clientes con saldo pendiente, revisa el historial de pagos y registra abonos parciales con recibo.',
    placement: 'top',
    roles: ['ADMIN', 'RECEPCIONISTA']
  }
];
