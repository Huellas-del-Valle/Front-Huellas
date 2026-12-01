import { TourStep } from '../guided-tour.model';

export const CLINICAL_MODULE_TOUR_STEPS: readonly TourStep[] = [
  // Módulo 1: Gestión de Propietarios / Clientes (/clients)
  {
    id: 'clinical-clients-search',
    moduleLabel: 'Clientes',
    route: '/clients',
    targetSelector: '[data-tour="clients-search-input"]',
    title: 'Búsqueda Rápida por Cédula o Nombre',
    description:
      'Consulta propietarios existentes por documento, nombre o teléfono antes de crear un registro nuevo para evitar duplicados.',
    placement: 'bottom',
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  },
  {
    id: 'clinical-clients-create',
    moduleLabel: 'Clientes',
    route: '/clients',
    targetSelector: '[data-tour="clients-create-btn"]',
    title: 'Registrar Nuevo Propietario',
    description:
      'Haz clic en «Nuevo Propietario» para abrir el formulario de registro con autorización de datos personales.',
    placement: 'bottom',
    requireTargetClick: true,
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  },
  {
    id: 'clinical-clients-modal',
    moduleLabel: 'Clientes',
    route: '/clients',
    targetSelector: '[data-tour="clients-modal-form"]',
    title: 'Cumplimiento Ley 1581 (Habeas Data)',
    description:
      'Ingresa identificación, datos de contacto y marca obligatoriamente la autorización de tratamiento de datos personales antes de guardar.',
    placement: 'right',
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  },
  {
    id: 'clinical-clients-actions',
    moduleLabel: 'Clientes',
    route: '/clients',
    targetSelector: '[data-tour="clients-table-actions"]',
    title: 'Detalle de Mascotas y Edición',
    description:
      'Usa «Ver Detalle» para revisar las mascotas vinculadas al propietario o «Editar» para actualizar su dirección y teléfono.',
    placement: 'left',
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  },

  // Módulo 2: Registro de Pacientes y Mascotas (/patients)
  {
    id: 'clinical-pets-filters',
    moduleLabel: 'Mascotas',
    route: '/patients',
    targetSelector: '[data-tour="pets-filters-bar"]',
    title: 'Control Anti-Homonimia (RNF-04)',
    description:
      'Filtra pacientes por especie (Caninos/Felinos) o busca por su código único institucional (ej. HUV-2026-0001) para diferenciar mascotas con el mismo nombre.',
    placement: 'bottom',
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  },
  {
    id: 'clinical-pets-create',
    moduleLabel: 'Mascotas',
    route: '/patients',
    targetSelector: '[data-tour="pets-create-btn"]',
    title: 'Admisión de Nuevo Paciente',
    description:
      'Pulsa «Registrar Nueva Mascota» para vincular un paciente a su propietario.',
    placement: 'bottom',
    requireTargetClick: true,
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  },
  {
    id: 'clinical-pets-modal',
    moduleLabel: 'Mascotas',
    route: '/patients/new',
    targetSelector: '[data-tour="pets-modal-form"]',
    title: 'Datos Biométricos del Paciente',
    description:
      'Asocia el propietario, especifica especie, raza, sexo y fecha de nacimiento para habilitar su historia clínica y esquema de vacunación.',
    placement: 'right',
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  },
  {
    id: 'clinical-pets-actions',
    moduleLabel: 'Mascotas',
    route: '/patients',
    targetSelector: '[data-tour="pets-table-actions"]',
    title: 'Expediente Médico y Carnet Digital',
    description:
      'Desde la columna de acciones accede al historial clínico completo, evoluciones médicas y registro de vacunas del paciente.',
    placement: 'left',
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  },

  // Módulo 3: Calendario de Citas y Disponibilidad (/appointments)
  {
    id: 'clinical-appointments-kpis',
    moduleLabel: 'Agenda de Citas',
    route: '/appointments',
    targetSelector: '[data-tour="appointments-kpi-cards"]',
    title: 'Estado de la Agenda Clínica',
    description:
      'Monitorea en tiempo real las citas programadas, pendientes por confirmar, confirmadas y atendidas.',
    placement: 'bottom',
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  },
  {
    id: 'clinical-appointments-toolbar',
    moduleLabel: 'Agenda de Citas',
    route: '/appointments',
    targetSelector: '[data-tour="appointments-toolbar"]',
    title: 'Navegación por Fecha y Vista Mes/Semana/Día',
    description:
      'Usa el calendario «Ir a fecha» para saltar a cualquier día exacto, filtra por médico veterinario o alterna entre vista mensual, semanal y diaria.',
    placement: 'bottom',
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  },
  {
    id: 'clinical-appointments-create',
    moduleLabel: 'Agenda de Citas',
    route: '/appointments',
    targetSelector: '[data-tour="appointments-create-btn"]',
    title: 'Programar Nueva Consulta',
    description:
      'Haz clic en «Agendar Cita» (o en el signo + de cualquier día del calendario) para reservar un turno médico.',
    placement: 'bottom',
    requireTargetClick: true,
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  },
  {
    id: 'clinical-appointments-modal',
    moduleLabel: 'Agenda de Citas',
    route: '/appointments',
    targetSelector: '[data-tour="appointments-modal-form"]',
    title: 'Asignación de Veterinario y Horario',
    description:
      'Selecciona paciente, profesional asignado, fecha, hora y motivo de consulta; el sistema valida disponibilidad para evitar cruces de horario.',
    placement: 'right',
    roles: ['ADMIN', 'VETERINARIO', 'RECEPCIONISTA']
  }
];
