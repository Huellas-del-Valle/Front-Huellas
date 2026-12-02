import { RbacModuleKey, RbacPermissionAction } from '../services/role-management.service';

export type TourUserRole = 'ADMIN' | 'VETERINARIO' | 'RECEPCIONISTA';

export type TourPlacement = 'top' | 'bottom' | 'left' | 'right' | 'center';

export interface TourStep {
  readonly id: string;
  readonly moduleLabel: string;
  readonly moduleKey?: RbacModuleKey;
  readonly requiredAction?: RbacPermissionAction;
  readonly route: string;
  readonly targetSelector?: string;
  readonly title: string;
  readonly description: string;
  readonly placement: TourPlacement;
  readonly requireTargetClick?: boolean;
  readonly roles: readonly TourUserRole[];
}

export interface TargetHighlightRect {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}
