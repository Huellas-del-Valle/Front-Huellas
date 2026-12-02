import {
  DestroyRef,
  Injectable,
  NgZone,
  computed,
  inject,
  signal
} from '@angular/core';
import { Router } from '@angular/router';
import {
  TargetHighlightRect,
  TourPlacement,
  TourStep,
  TourUserRole
} from './guided-tour.model';
import { ADMIN_MODULE_TOUR_STEPS } from './steps/admin-tour.steps';
import { CLINICAL_MODULE_TOUR_STEPS } from './steps/clinical-tour.steps';
import { LOGISTICS_FINANCE_TOUR_STEPS } from './steps/logistics-finance-tour.steps';
import { ToastService } from '../ui/toast/toast.service';
import {
  RbacModuleKey,
  RbacPermissionAction,
  RoleManagementService
} from '../services/role-management.service';

const STORAGE_PREFIX = 'huellas_tour_completed_';
const HIGHLIGHT_PADDING_PX = 6;
const POLL_INTERVAL_MS = 80;
const POLL_TIMEOUT_MS = 1500;

@Injectable({
  providedIn: 'root'
})
export class GuidedTourService {
  private readonly router = inject(Router);
  private readonly ngZone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastService = inject(ToastService);
  private readonly roleManagementService = inject(RoleManagementService);

  readonly isOpen = signal<boolean>(false);
  readonly isModeSelectorOpen = signal<boolean>(false);
  readonly activeRole = signal<TourUserRole>('ADMIN');
  readonly activeSteps = signal<readonly TourStep[]>([]);
  readonly currentStepIndex = signal<number>(0);
  readonly targetRect = signal<TargetHighlightRect | null>(null);
  readonly isNavigating = signal<boolean>(false);
  readonly activeContextOverride = signal<{
    readonly title: string;
    readonly description: string;
    readonly placement?: TourPlacement;
  } | null>(null);

  private readonly rawCurrentStep = computed<TourStep | null>(
    () => this.activeSteps()[this.currentStepIndex()] ?? null
  );
  readonly currentStep = computed<TourStep | null>(() => {
    const base = this.rawCurrentStep();
    if (!base) return null;
    const override = this.activeContextOverride();
    if (!override) return base;
    return {
      ...base,
      title: override.title,
      description: override.description,
      placement: override.placement ?? base.placement
    };
  });
  readonly totalSteps = computed<number>(() => this.activeSteps().length);
  readonly progressPercent = computed<number>(() =>
    this.totalSteps() > 0
      ? Math.round(((this.currentStepIndex() + 1) / this.totalSteps()) * 100)
      : 0
  );

  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private clickAdvanceTimer: ReturnType<typeof setTimeout> | null = null;
  private domObserver: MutationObserver | null = null;
  private domCheckTimer: ReturnType<typeof setTimeout> | null = null;
  private hadTargetInDom = false;
  private activeTargetElement: HTMLElement | null = null;
  private activeTargetClickHandler: (() => void) | null = null;
  private globalListenersAttached = false;

  private getStepsForRole(role: TourUserRole): readonly TourStep[] {
    let rawSteps: readonly TourStep[];

    if (role === 'VETERINARIO') {
      rawSteps = [
        ...CLINICAL_MODULE_TOUR_STEPS,
        ...LOGISTICS_FINANCE_TOUR_STEPS
      ].filter((step) => step.roles.includes('VETERINARIO'));
    } else if (role === 'RECEPCIONISTA') {
      rawSteps = [
        ...LOGISTICS_FINANCE_TOUR_STEPS,
        ...CLINICAL_MODULE_TOUR_STEPS
      ].filter((step) => step.roles.includes('RECEPCIONISTA'));
    } else {
      rawSteps = [
        ...ADMIN_MODULE_TOUR_STEPS,
        ...CLINICAL_MODULE_TOUR_STEPS,
        ...LOGISTICS_FINANCE_TOUR_STEPS
      ].filter((step) => step.roles.includes('ADMIN'));
    }

    return rawSteps.filter((step) => this.isStepPermittedForRole(role, step));
  }

  private isStepPermittedForRole(role: TourUserRole, step: TourStep): boolean {
    const moduleKey = step.moduleKey ?? this.resolveModuleKeyFromRoute(step.route);
    if (!moduleKey) {
      return true;
    }

    if (!this.roleManagementService.hasPermission(role, moduleKey, 'canView')) {
      return false;
    }

    const requiredAction: RbacPermissionAction =
      step.requiredAction ??
      (step.id.endsWith('-create') || step.id.endsWith('-modal') ? 'canCreate' : 'canView');

    return this.roleManagementService.hasPermission(role, moduleKey, requiredAction);
  }

  private resolveModuleKeyFromRoute(route: string): RbacModuleKey | null {
    if (route.startsWith('/roles') || route.startsWith('/users')) return 'users-roles';
    if (route.startsWith('/clients') || route.startsWith('/patients')) return 'clients-patients';
    if (route.startsWith('/medical-records')) return 'medical-records';
    if (route.startsWith('/appointments')) return 'appointments';
    if (route.startsWith('/inventory') || route.startsWith('/suppliers')) return 'inventory';
    if (route.startsWith('/billing') || route.startsWith('/cash')) return 'billing';
    if (route.startsWith('/reports')) return 'reports';
    return null;
  }

  private readonly onViewportChange = (): void => {
    this.recalculateTargetRect();
  };

  private readonly onWindowKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && (this.isOpen() || this.isModeSelectorOpen())) {
      event.preventDefault();
      this.skipTour();
    }
  };

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.cleanupStepListeners();
      this.detachGlobalListeners();
    });
  }

  openTourLauncher(role?: TourUserRole): void {
    if (role) {
      this.activeRole.set(role);
    }
    this.isModeSelectorOpen.set(true);
  }

  closeTourLauncher(): void {
    this.isModeSelectorOpen.set(false);
  }

  startFullRoleTour(role: TourUserRole = this.activeRole()): void {
    this.activeRole.set(role);
    this.isModeSelectorOpen.set(false);

    const roleSteps = this.getStepsForRole(role);
    if (roleSteps.length === 0) {
      this.toastService.info(
        'Tutorial no disponible',
        'No hay pasos configurados para este rol.'
      );
      return;
    }

    this.activeSteps.set(roleSteps);
    this.currentStepIndex.set(0);
    this.isOpen.set(true);
    this.attachGlobalListeners();
    void this.prepareCurrentStep();
  }

  startCurrentPageTour(role: TourUserRole = this.activeRole()): void {
    this.activeRole.set(role);
    this.isModeSelectorOpen.set(false);

    const currentPath = this.getNormalizedCurrentPath();
    const pageSteps = this.getStepsForRole(role).filter(
      (step) => step.route === currentPath
    );

    if (pageSteps.length === 0) {
      this.toastService.info(
        'Sin recorrido específico',
        'Esta pantalla no tiene pasos guiados específicos. Puedes iniciar el Recorrido Completo del Rol.'
      );
      return;
    }

    this.activeSteps.set(pageSteps);
    this.currentStepIndex.set(0);
    this.isOpen.set(true);
    this.attachGlobalListeners();
    void this.prepareCurrentStep();
  }

  /** Alias compatible para llamadas directas */
  startTour(role: TourUserRole = this.activeRole()): void {
    this.startFullRoleTour(role);
  }

  checkAutoStart(role: TourUserRole): void {
    this.activeRole.set(role);
    if (!this.hasSeenTour(role)) {
      this.startFullRoleTour(role);
    }
  }

  hasSeenTour(role: TourUserRole): boolean {
    try {
      return localStorage.getItem(`${STORAGE_PREFIX}${role}`) === 'true';
    } catch {
      return false;
    }
  }

  async nextStep(): Promise<void> {
    if (this.currentStepIndex() < this.totalSteps() - 1) {
      this.currentStepIndex.update((idx) => idx + 1);
      await this.prepareCurrentStep();
    } else {
      this.finishTour();
    }
  }

  async prevStep(): Promise<void> {
    if (this.currentStepIndex() > 0) {
      this.currentStepIndex.update((idx) => idx - 1);
      await this.prepareCurrentStep();
    }
  }

  skipTour(): void {
    this.markAsCompleted(this.activeRole());
    this.closeAll();
  }

  finishTour(): void {
    this.markAsCompleted(this.activeRole());
    this.closeAll();
    this.toastService.success(
      '¡Recorrido completado!',
      'Ya conoces todos los módulos habilitados para tu rol.'
    );
  }

  async prepareCurrentStep(): Promise<void> {
    this.cleanupStepListeners();
    this.activeContextOverride.set(null);

    const step = this.rawCurrentStep();
    if (!step) {
      this.finishTour();
      return;
    }

    // Cerrar modales abiertos si el paso actual apunta a un elemento fuera de modal
    if (!step.targetSelector?.includes('modal')) {
      this.closeAnyOpenModal();
    }

    const currentPath = this.getNormalizedCurrentPath();
    if (step.route && currentPath !== step.route) {
      this.isNavigating.set(true);
      this.targetRect.set(null);
      try {
        await this.router.navigate([step.route]);
      } catch {
        // Ignorar si el router de pruebas aisladas no tiene registrada la ruta
      } finally {
        this.isNavigating.set(false);
      }
    }

    this.attachDomObserver(step);

    if (!step.targetSelector) {
      this.targetRect.set(null);
      return;
    }

    this.pollForTargetElement(step);
  }

  recalculateTargetRect(): void {
    if (!this.isOpen()) return;
    const step = this.rawCurrentStep();
    if (!step || typeof document === 'undefined') {
      this.targetRect.set(null);
      return;
    }

    // Regla de prioridad de modal abierto
    if (!step.targetSelector?.includes('modal')) {
      const openModal = this.findActiveModalElement();
      if (openModal) {
        this.setHighlightForElement(openModal);
        return;
      }
    }

    // Regla de sub-vista de detalle de cliente
    const currentPath = this.getNormalizedCurrentPath();
    if (step.id === 'clinical-clients-actions' && currentPath.startsWith('/clients/')) {
      const detailCard = document.querySelector<HTMLElement>('[data-tour="client-detail-card"]');
      if (detailCard) {
        this.setHighlightForElement(detailCard);
        return;
      }
    }

    if (!step.targetSelector) {
      this.targetRect.set(null);
      return;
    }

    const element = document.querySelector<HTMLElement>(step.targetSelector);
    if (!element) {
      this.targetRect.set(null);
      return;
    }

    this.setHighlightForElement(element);
  }

  private setHighlightForElement(element: HTMLElement): void {
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      this.targetRect.set(null);
      return;
    }

    this.targetRect.set({
      top: Math.max(0, rect.top - HIGHLIGHT_PADDING_PX),
      left: Math.max(0, rect.left - HIGHLIGHT_PADDING_PX),
      width: rect.width + HIGHLIGHT_PADDING_PX * 2,
      height: rect.height + HIGHLIGHT_PADDING_PX * 2
    });
  }

  private findActiveModalElement(): HTMLElement | null {
    if (typeof document === 'undefined') return null;

    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>(
        '[data-tour-modal="true"], div.fixed.inset-0[role="dialog"] > div, div.fixed.inset-0[role="alertdialog"] > div'
      )
    );

    for (const el of candidates) {
      if (
        el.closest('[data-testid="tour-popover-card"]') ||
        el.closest('[data-testid="tour-mode-selector-modal"]')
      ) {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return el;
      }
    }

    return null;
  }

  private pollForTargetElement(step: TourStep): void {
    if (typeof document === 'undefined' || !step.targetSelector) {
      this.targetRect.set(null);
      return;
    }

    this.hadTargetInDom = false;
    const selector = step.targetSelector;
    const immediate = document.querySelector<HTMLElement>(selector);
    if (immediate) {
      this.activateTargetElement(immediate, step);
      return;
    }

    const startTime = Date.now();
    this.pollTimer = setInterval(() => {
      const found = document.querySelector<HTMLElement>(selector);
      if (found) {
        this.clearPollTimer();
        this.ngZone.run(() => this.activateTargetElement(found, step));
        return;
      }

      if (Date.now() - startTime >= POLL_TIMEOUT_MS) {
        this.clearPollTimer();
        this.ngZone.run(() => this.targetRect.set(null));
      }
    }, POLL_INTERVAL_MS);
  }

  private activateTargetElement(element: HTMLElement, step: TourStep): void {
    this.hadTargetInDom = true;
    if (typeof element.scrollIntoView === 'function') {
      element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    }

    const rect = element.getBoundingClientRect();
    this.targetRect.set({
      top: Math.max(0, rect.top - HIGHLIGHT_PADDING_PX),
      left: Math.max(0, rect.left - HIGHLIGHT_PADDING_PX),
      width: rect.width + HIGHLIGHT_PADDING_PX * 2,
      height: rect.height + HIGHLIGHT_PADDING_PX * 2
    });

    this.attachDomObserver(step);

    if (step.requireTargetClick) {
      const handler = (): void => {
        this.clickAdvanceTimer = setTimeout(() => {
          this.ngZone.run(() => {
            void this.nextStep();
          });
        }, 250);
      };
      this.activeTargetElement = element;
      this.activeTargetClickHandler = handler;
      element.addEventListener('click', handler, { once: true });
    }
  }

  private attachDomObserver(step: TourStep): void {
    if (
      typeof MutationObserver === 'undefined' ||
      typeof document === 'undefined' ||
      !document.body
    ) {
      return;
    }

    this.detachDomObserver();

    this.ngZone.runOutsideAngular(() => {
      this.domObserver = new MutationObserver(() => {
        if (this.domCheckTimer !== null) {
          clearTimeout(this.domCheckTimer);
        }
        this.domCheckTimer = setTimeout(() => {
          this.domCheckTimer = null;
          if (!this.isOpen() || this.isNavigating()) {
            return;
          }
          const activeStep = this.rawCurrentStep();
          if (!activeStep || activeStep.id !== step.id) {
            return;
          }

          this.ngZone.run(() => this.syncDomState(activeStep));
        }, 50);
      });

      this.domObserver.observe(document.body, {
        childList: true,
        subtree: true
      });
    });
  }

  private syncDomState(activeStep: TourStep): void {
    const isDedicatedModalStep = Boolean(activeStep.targetSelector?.includes('modal'));

    // 1. Prioridad máxima: si se abrió un modal sobre un paso de fondo, iluminar el modal
    if (!isDedicatedModalStep) {
      const openModal = this.findActiveModalElement();
      if (openModal) {
        this.setHighlightForElement(openModal);
        this.activeContextOverride.set({
          title: 'Formulario de Edición / Registro Activo',
          description:
            'Modifica o completa los campos permitidos y pulsa Guardar o Cancelar para continuar con el recorrido.',
          placement: 'right'
        });
        return;
      }
    }

    // 2. Sub-vista detalle de cliente (/clients/:id) desde el paso de acciones de tabla
    const currentPath = this.getNormalizedCurrentPath();
    if (activeStep.id === 'clinical-clients-actions' && currentPath.startsWith('/clients/')) {
      const detailCard = document.querySelector<HTMLElement>('[data-tour="client-detail-card"]');
      if (detailCard) {
        this.setHighlightForElement(detailCard);
        this.activeContextOverride.set({
          title: 'Ficha Detalle del Propietario',
          description:
            'Consulta los datos protegidos y las mascotas vinculadas al propietario. Pulsa el botón de volver (←) para regresar a la tabla.',
          placement: 'top'
        });
        return;
      }
    }

    // 3. Si el modal o la sub-vista se cerraron, limpiar override y restaurar paso original
    if (this.activeContextOverride() !== null) {
      this.activeContextOverride.set(null);
    }

    if (!activeStep.targetSelector) {
      this.targetRect.set(null);
      return;
    }

    const currentEl = document.querySelector<HTMLElement>(activeStep.targetSelector);
    if (!currentEl && this.hadTargetInDom) {
      this.targetRect.set(null);
      const routeChanged = currentPath !== activeStep.route;
      if (routeChanged || activeStep.requireTargetClick) {
        void this.nextStep();
      }
      return;
    }

    if (currentEl) {
      this.hadTargetInDom = true;
      this.setHighlightForElement(currentEl);
    }
  }

  private detachDomObserver(): void {
    if (this.domCheckTimer !== null) {
      clearTimeout(this.domCheckTimer);
      this.domCheckTimer = null;
    }
    if (this.domObserver) {
      this.domObserver.disconnect();
      this.domObserver = null;
    }
  }

  private closeAll(): void {
    this.cleanupStepListeners();
    this.detachGlobalListeners();
    this.activeContextOverride.set(null);
    this.isOpen.set(false);
    this.isModeSelectorOpen.set(false);
    this.targetRect.set(null);
    this.isNavigating.set(false);
  }

  private cleanupStepListeners(): void {
    this.clearPollTimer();
    this.detachDomObserver();
    this.hadTargetInDom = false;
    if (this.clickAdvanceTimer !== null) {
      clearTimeout(this.clickAdvanceTimer);
      this.clickAdvanceTimer = null;
    }
    if (this.activeTargetElement && this.activeTargetClickHandler) {
      this.activeTargetElement.removeEventListener('click', this.activeTargetClickHandler);
    }
    this.activeTargetElement = null;
    this.activeTargetClickHandler = null;
  }

  private clearPollTimer(): void {
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private attachGlobalListeners(): void {
    if (this.globalListenersAttached || typeof window === 'undefined') {
      return;
    }
    window.addEventListener('resize', this.onViewportChange);
    window.addEventListener('scroll', this.onViewportChange, true);
    window.addEventListener('keydown', this.onWindowKeyDown);
    this.globalListenersAttached = true;
  }

  private detachGlobalListeners(): void {
    if (!this.globalListenersAttached || typeof window === 'undefined') {
      return;
    }
    window.removeEventListener('resize', this.onViewportChange);
    window.removeEventListener('scroll', this.onViewportChange, true);
    window.removeEventListener('keydown', this.onWindowKeyDown);
    this.globalListenersAttached = false;
  }

  private getNormalizedCurrentPath(): string {
    const raw = (this.router.url || '/').split('?')[0];
    if (raw === '/pets') return '/patients';
    if (raw === '/providers') return '/suppliers';
    return raw;
  }

  private closeAnyOpenModal(): void {
    if (typeof document === 'undefined') return;
    const closeBtn = document.querySelector<HTMLElement>('[data-tour-modal-close]');
    closeBtn?.click();
  }

  private markAsCompleted(role: TourUserRole): void {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${role}`, 'true');
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }
}
