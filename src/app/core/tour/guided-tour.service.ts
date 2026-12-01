import { Injectable, signal, computed } from '@angular/core';
import { TourStep, TourUserRole } from './guided-tour.model';

@Injectable({
  providedIn: 'root'
})
export class GuidedTourService {
  /** Estado de visibilidad del overlay del tutorial */
  readonly isOpen = signal<boolean>(false);

  /** Índice del paso actual (base 0) */
  readonly currentStepIndex = signal<number>(0);

  /** Rol activo configurado para el recorrido */
  readonly activeRole = signal<TourUserRole>('ADMIN');

  /** Definición exhaustiva de los recorridos guiados por rol y vista principal */
  private readonly tourStepsByRole: Record<TourUserRole, readonly TourStep[]> = {
    ADMIN: [
      {
        id: 'admin-welcome',
        title: 'Bienvenida al Panel Administrativo',
        description: 'Te damos la bienvenida al panel central de Huellas del Valle S.A.S. Aquí supervisas y gestionas todas las operaciones clínicas, administrativas y financieras de la institución.',
        position: 'center'
      },
      {
        id: 'admin-sidebar',
        targetSelector: 'aside',
        title: 'Menú Lateral de Módulos',
        description: 'Accede rápidamente a todos los módulos: Roles y Permisos, Gestión de Usuarios, Clientes, Mascotas, Agenda de Citas, Inventario, Proveedores, Caja y Reportes de Auditoría.',
        position: 'right'
      },
      {
        id: 'admin-kpis',
        targetSelector: 'main',
        title: 'Indicadores Rápidos de Personal',
        description: 'Visualiza en tiempo real el resumen de colaboradores totales, cuentas activas y personal inactivo en la clínica.',
        position: 'bottom'
      },
      {
        id: 'admin-new-user',
        targetSelector: 'main button',
        title: 'Crear Nuevo Empleado',
        description: 'Registra fácilmente nuevos colaboradores del equipo, asignando su rol RBAC (Administrador, Veterinario o Recepcionista) y credenciales seguras.',
        position: 'left'
      },
      {
        id: 'admin-table-controls',
        targetSelector: 'table',
        title: 'Buscador, Filtros y Tabla de Control',
        description: 'Filtra al personal por rol o estado de cuenta, y gestiona la activación o desactivación de accesos de manera inmediata.',
        position: 'bottom'
      }
    ],
    VETERINARIO: [
      {
        id: 'vet-welcome',
        title: 'Bienvenida al Área Clínica',
        description: 'Te damos la bienvenida a tu espacio de trabajo médico. Aquí coordinas la atención de pacientes, consultas del día y expedientes veterinarios.',
        position: 'center'
      },
      {
        id: 'vet-sidebar',
        targetSelector: 'aside',
        title: 'Navegación Clínica',
        description: 'Acceso directo y enfocado a tu trabajo: Agenda de Citas, Fichas de Clientes, Expedientes de Mascotas, Historia Clínica Digital y Carnet de Vacunación.',
        position: 'right'
      },
      {
        id: 'vet-appointments',
        targetSelector: 'main',
        title: 'Turnos y Consultas del Día',
        description: 'Monitorea las citas programadas para tu turno, confirma el ingreso a consulta médica o reprograma turnos con validación de horarios.',
        position: 'bottom'
      },
      {
        id: 'vet-new-consultation',
        targetSelector: 'main button',
        title: 'Registro de Nueva Cita y Atención',
        description: 'Programa citas de control post-consulta o abre directamente la atención médica para registrar anamnesis, constantes y prescripción.',
        position: 'left'
      }
    ],
    RECEPCIONISTA: [
      {
        id: 'cajero-welcome',
        title: 'Bienvenida a Recepción y Tesorería',
        description: 'Te damos la bienvenida al módulo de operaciones de caja y admisión. Aquí gestionas el flujo diario de efectivo, cobros y recaudos.',
        position: 'center'
      },
      {
        id: 'cajero-sidebar',
        targetSelector: 'aside',
        title: 'Módulos de Recepción',
        description: 'Acceso a Control de Caja y Arqueo, Terminal POS para ventas y cobros mixtos, Cartera de Créditos diferidos, Clientes y Agenda.',
        position: 'right'
      },
      {
        id: 'cajero-cash-open',
        targetSelector: 'main button',
        title: 'Apertura y Arqueo de Turno',
        description: 'La apertura de caja con fondo base monetario es obligatoria al inicio de la jornada antes de registrar cobros en la terminal POS.',
        position: 'bottom'
      },
      {
        id: 'cajero-cash-movements',
        targetSelector: 'main',
        title: 'Movimientos Menores y Cierre',
        description: 'Asienta entradas y salidas menores justificadas, y al terminar el turno efectúa el arqueo ciego detallando el conteo por denominaciones.',
        position: 'left'
      }
    ]
  };

  /** Lista de pasos para el rol actual */
  readonly steps = computed<readonly TourStep[]>(() => {
    return this.tourStepsByRole[this.activeRole()] ?? this.tourStepsByRole.ADMIN;
  });

  /** Paso activo en el recorrido */
  readonly currentStep = computed<TourStep | null>(() => {
    const list = this.steps();
    const idx = this.currentStepIndex();
    return list[idx] ?? null;
  });

  /** Total de pasos en el recorrido activo */
  readonly totalSteps = computed<number>(() => {
    return this.steps().length;
  });

  /**
   * Comprueba si el usuario ya vio el tutorial para este rol.
   * Si no lo ha visto, lo inicia automáticamente.
   */
  checkAutoStart(role: TourUserRole): void {
    if (!this.isTourSeen(role)) {
      this.startTour(role);
    }
  }

  /** Inicia el recorrido guiado para un rol dado o el activo */
  startTour(role?: TourUserRole): void {
    if (role) {
      this.activeRole.set(role);
    }
    this.currentStepIndex.set(0);
    this.isOpen.set(true);
  }

  /** Avanza al siguiente paso del tutorial */
  nextStep(): void {
    const nextIdx = this.currentStepIndex() + 1;
    if (nextIdx < this.totalSteps()) {
      this.currentStepIndex.set(nextIdx);
    } else {
      this.finishTour();
    }
  }

  /** Retrocede al paso anterior */
  prevStep(): void {
    const prevIdx = this.currentStepIndex() - 1;
    if (prevIdx >= 0) {
      this.currentStepIndex.set(prevIdx);
    }
  }

  /** Omite el tutorial y guarda preferencia en localStorage */
  skipTour(): void {
    this.isOpen.set(false);
    this.markTourAsSeen(this.activeRole());
  }

  /** Finaliza el tutorial exitosamente y guarda en localStorage */
  finishTour(): void {
    this.isOpen.set(false);
    this.markTourAsSeen(this.activeRole());
  }

  /** Verifica en localStorage si ya se completó u omitió el tour */
  isTourSeen(role: TourUserRole): boolean {
    try {
      return localStorage.getItem(this.getStorageKey(role)) === 'true';
    } catch {
      return false;
    }
  }

  /** Restablece la bandera en localStorage (para pruebas o reset manual) */
  resetTourSeen(role: TourUserRole): void {
    try {
      localStorage.removeItem(this.getStorageKey(role));
    } catch {
      // Ignorar restricciones en entornos sin localStorage
    }
  }

  private markTourAsSeen(role: TourUserRole): void {
    try {
      localStorage.setItem(this.getStorageKey(role), 'true');
    } catch {
      // Ignorar restricciones en entornos sin localStorage
    }
  }

  private getStorageKey(role: TourUserRole): string {
    return `huellas_tour_seen_${role}`;
  }
}
