export type RoleIconKey =
  | 'shield'
  | 'stethoscope'
  | 'calendar'
  | 'boxes'
  | 'cash-register'
  | 'paw'
  | 'syringe'
  | 'clipboard-medical'
  | 'user-tie'
  | 'headset'
  | 'pill'
  | 'truck'
  | 'chart-bar'
  | 'heart-pulse'
  | 'microscope'
  | 'badge-check'
  | 'wallet'
  | 'key';

export interface RoleIconDefinition {
  readonly key: RoleIconKey;
  readonly label: string;
}

export const ROLE_ICONS_CATALOG: readonly RoleIconDefinition[] = [
  { key: 'shield', label: 'Escudo / Seguridad' },
  { key: 'stethoscope', label: 'Estetoscopio / Médico' },
  { key: 'calendar', label: 'Agenda / Citas' },
  { key: 'boxes', label: 'Inventario / Bodega' },
  { key: 'cash-register', label: 'Caja / Facturación' },
  { key: 'paw', label: 'Huella / Clínica' },
  { key: 'syringe', label: 'Vacunación / Laboratorio' },
  { key: 'clipboard-medical', label: 'Historia Clínica' },
  { key: 'user-tie', label: 'Coordinación / Gerencia' },
  { key: 'headset', label: 'Atención al Cliente' },
  { key: 'pill', label: 'Farmacia / Medicamentos' },
  { key: 'truck', label: 'Proveedores / Logística' },
  { key: 'chart-bar', label: 'Reportes / Auditoría' },
  { key: 'heart-pulse', label: 'Urgencias / Hospitalización' },
  { key: 'microscope', label: 'Diagnóstico / Laboratorio' },
  { key: 'badge-check', label: 'Supervisor / Calidad' },
  { key: 'wallet', label: 'Cartera / Créditos' },
  { key: 'key', label: 'Control de Acceso' }
];
