export type TourUserRole = 'ADMIN' | 'VETERINARIO' | 'RECEPCIONISTA';

export interface TourStep {
  readonly id: string;
  readonly targetSelector?: string; // selector CSS opcional (ej. 'aside', 'main button')
  readonly title: string;
  readonly description: string;
  readonly position: 'center' | 'right' | 'bottom' | 'left';
}
