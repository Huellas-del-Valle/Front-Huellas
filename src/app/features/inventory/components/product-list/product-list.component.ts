import {
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  OnInit,
  inject,
  signal,
  computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { InventoryService } from '../../services/inventory.service';
import { CsvExportService } from '../../../../core/services/csv-export.service';
import { SessionService } from '../../../../core/services/session.service';
import { RoleManagementService } from '../../../../core/services/role-management.service';
import {
  InventoryAlertsResponse,
  InventoryMovementRecord,
  InventoryProduct,
  ProductCategory,
  ProductRowAlertEvaluation,
  StockAlertSeverity,
  Supplier,
  evaluateProductRowAlert
} from '../../models/inventory.model';
import { InventoryAlertsComponent } from '../inventory-alerts/inventory-alerts.component';
import { ProductFormDialogComponent } from '../product-form-dialog/product-form-dialog.component';
import { ProductMovementDialogComponent } from '../product-movement-dialog/product-movement-dialog.component';

const DEMO_SUPPLIERS: readonly Supplier[] = [
  {
    id: 'sup-1',
    taxId: '900123456-1',
    name: 'Distribuidora VetSalud S.A.S.',
    contactName: 'Laura Morales',
    phone: '3104567890',
    email: 'ventas@vetsalud.com.co',
    address: 'Calle 14 # 8-22, Mocoa'
  },
  {
    id: 'sup-2',
    taxId: '800456789-2',
    name: 'Laboratorios ZooFarma Colombia',
    contactName: 'Andrés Felipe Castro',
    phone: '3157891234',
    email: 'pedidos@zoofarma.co',
    address: 'Av. El Dorado # 68-15, Bogotá'
  },
  {
    id: 'sup-3',
    taxId: '901789123-4',
    name: 'Insumos Clínicos del Sur',
    contactName: 'Carolina Ramírez',
    phone: '3209876543',
    email: 'contacto@insumossur.com',
    address: 'Carrera 9 # 21-40, Pasto'
  }
];

function buildNearExpirationIso(daysFromNow: number): string {
  const target = new Date();
  target.setDate(target.getDate() + daysFromNow);
  return target.toISOString().split('T')[0];
}

const DEMO_PRODUCTS: readonly InventoryProduct[] = [
  {
    id: 'p-demo-1',
    sku: 'MED-001',
    name: 'Meloxicam 2mg',
    category: 'MEDICAMENTO',
    supplierId: 'sup-1',
    supplierName: 'Distribuidora VetSalud S.A.S.',
    unitPrice: 38000,
    currentStock: 4,
    minStock: 10,
    batchNumber: 'LOTE-552',
    expirationDate: buildNearExpirationIso(15)
  },
  {
    id: 'p-demo-2',
    sku: 'BIO-002',
    name: 'Vacuna Séxtuple Canina',
    category: 'BIOLOGICO',
    supplierId: 'sup-2',
    supplierName: 'Laboratorios ZooFarma Colombia',
    unitPrice: 54000,
    currentStock: 18,
    minStock: 6,
    batchNumber: 'LOTE-208',
    expirationDate: '2027-08-20'
  },
  {
    id: 'p-demo-3',
    sku: 'MED-003',
    name: 'Doxiciclina 100mg',
    category: 'MEDICAMENTO',
    supplierId: 'sup-2',
    supplierName: 'Laboratorios ZooFarma Colombia',
    unitPrice: 29500,
    currentStock: 0,
    minStock: 12,
    batchNumber: 'LOTE-311',
    expirationDate: '2027-05-10'
  },
  {
    id: 'p-demo-4',
    sku: 'INS-004',
    name: 'Bravecto 20-40kg',
    category: 'INSUMO',
    supplierId: 'sup-1',
    supplierName: 'Distribuidora VetSalud S.A.S.',
    unitPrice: 118000,
    currentStock: 14,
    minStock: 5,
    batchNumber: 'LOTE-774',
    expirationDate: '2027-10-15'
  },
  {
    id: 'p-demo-5',
    sku: 'INS-005',
    name: 'Solución Hartmann 500ml',
    category: 'INSUMO',
    supplierId: 'sup-3',
    supplierName: 'Insumos Clínicos del Sur',
    unitPrice: 12500,
    currentStock: 26,
    minStock: 10,
    batchNumber: 'LOTE-905',
    expirationDate: '2027-11-30'
  },
  {
    id: 'p-demo-6',
    sku: 'MED-006',
    name: 'Amoxicilina + Ácido Clavulánico',
    category: 'MEDICAMENTO',
    supplierId: 'sup-2',
    supplierName: 'Laboratorios ZooFarma Colombia',
    unitPrice: 44000,
    currentStock: 22,
    minStock: 8,
    batchNumber: 'LOTE-619',
    expirationDate: '2027-07-01'
  }
];

const DEMO_ALERTS: InventoryAlertsResponse = {
  summary: { totalLowStock: 1, totalNearExpiration: 1 },
  lowStock: [
    { productId: 'p-demo-1', name: 'Meloxicam 2mg', currentStock: 4, minStock: 10 }
  ],
  nearExpiration: [
    {
      productId: 'p-demo-1',
      name: 'Meloxicam 2mg',
      batchNumber: 'LOTE-552',
      expirationDate: buildNearExpirationIso(15),
      daysLeft: 15
    }
  ]
};

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    InventoryAlertsComponent,
    ProductFormDialogComponent,
    ProductMovementDialogComponent
  ],
  templateUrl: './product-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductListComponent implements OnInit {
  private readonly inventoryService = inject(InventoryService);
  private readonly csvExportService = inject(CsvExportService);
  private readonly sessionService = inject(SessionService);
  private readonly roleService = inject(RoleManagementService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly authRole = computed(
    () => this.sessionService.getUserRole() || this.sessionService.role() || ''
  );
  readonly canCreate = computed(() =>
    this.roleService.hasPermission(this.authRole(), 'inventory', 'canCreate')
  );
  readonly canManageInventory = computed(
    () => this.authRole().trim().toUpperCase() === 'ADMIN' || this.canCreate()
  );
  readonly canEdit = computed(() =>
    this.roleService.hasPermission(this.authRole(), 'inventory', 'canEdit')
  );
  readonly canDeactivate = computed(() =>
    this.roleService.hasPermission(this.authRole(), 'inventory', 'canDeactivate')
  );

  readonly products = signal<readonly InventoryProduct[]>([]);
  readonly suppliers = signal<readonly Supplier[]>([]);
  readonly alerts = signal<InventoryAlertsResponse | null>(null);

  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly feedbackMessage = signal<string | null>(null);

  // Filtros reactivos
  readonly searchTerm = signal<string>('');
  readonly categoryFilter = signal<ProductCategory | 'ALL'>('ALL');
  readonly supplierFilter = signal<string>('ALL');
  readonly severityFilter = signal<StockAlertSeverity | 'ALL'>('ALL');

  // Estado de modales
  readonly isProductModalOpen = signal<boolean>(false);
  readonly editingProduct = signal<InventoryProduct | null>(null);
  readonly movementTargetProduct = signal<InventoryProduct | null>(null);

  readonly outOfStockCount = computed(
    () => this.products().filter((p) => p.currentStock <= 0).length
  );

  exportInventoryCsv(): void {
    this.csvExportService.exportToCsv(
      'huellas_inventario',
      [
        { header: 'SKU', key: 'sku' },
        { header: 'Producto', key: 'name' },
        { header: 'Categoría', key: 'category' },
        { header: 'Stock Actual', key: 'currentStock' },
        { header: 'Stock Mínimo', key: 'minStock' },
        { header: 'Precio Unitario', key: 'unitPrice' },
        { header: 'Lote', key: 'batchNumber' },
        { header: 'Vencimiento', key: 'expirationDate' }
      ],
      this.filteredProducts()
    );
  }

  readonly filteredProducts = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const cat = this.categoryFilter();
    const sup = this.supplierFilter();
    const sev = this.severityFilter();

    return this.products().filter((item) => {
      const matchesQuery =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.sku.toLowerCase().includes(query) ||
        (item.batchNumber?.toLowerCase().includes(query) ?? false);

      const matchesCat = cat === 'ALL' || item.category === cat;
      const matchesSup = sup === 'ALL' || item.supplierId === sup;
      const evaluation = evaluateProductRowAlert(item);
      const matchesSev = sev === 'ALL' || evaluation.severity === sev;

      return matchesQuery && matchesCat && matchesSup && matchesSev;
    });
  });

  ngOnInit(): void {
    this.loadInventoryData();
  }

  loadInventoryData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.inventoryService
      .getProducts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => {
          this.products.set(items);
          this.isLoading.set(false);
        },
        error: () => {
          this.products.set(DEMO_PRODUCTS);
          this.errorMessage.set(null);
          this.isLoading.set(false);
        }
      });

    this.inventoryService
      .getAlerts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (alertData) => this.alerts.set(alertData),
        error: () => this.alerts.set(DEMO_ALERTS)
      });

    this.inventoryService
      .getSuppliers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (supList) => this.suppliers.set(supList),
        error: () => this.suppliers.set(DEMO_SUPPLIERS)
      });
  }

  getRowAlert(product: InventoryProduct): ProductRowAlertEvaluation {
    return evaluateProductRowAlert(product);
  }

  getSupplierLabel(product: InventoryProduct): string {
    if (product.supplierName) return product.supplierName;
    const found = this.suppliers().find((s) => s.id === product.supplierId);
    return found ? found.name : 'Sin asignar';
  }

  openCreateProduct(): void {
    this.editingProduct.set(null);
    this.isProductModalOpen.set(true);
  }

  openEditProduct(product: InventoryProduct): void {
    this.editingProduct.set(product);
    this.isProductModalOpen.set(true);
  }

  closeProductModal(): void {
    this.isProductModalOpen.set(false);
    this.editingProduct.set(null);
  }

  onProductSaved(saved: InventoryProduct): void {
    const isEdit = this.editingProduct() !== null;
    this.products.update((list) =>
      isEdit ? list.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...list]
    );
    this.closeProductModal();
    this.feedbackMessage.set(
      `Producto "${saved.name}" ${isEdit ? 'actualizado' : 'registrado'} correctamente.`
    );
  }

  openMovementModal(product: InventoryProduct): void {
    this.movementTargetProduct.set(product);
  }

  closeMovementModal(): void {
    this.movementTargetProduct.set(null);
  }

  onMovementRegistered(record: InventoryMovementRecord): void {
    this.products.update((list) =>
      list.map((item) => {
        if (item.id !== record.productId) return item;
        const delta = record.type === 'ENTRADA' ? record.quantity : -record.quantity;
        return {
          ...item,
          currentStock: Math.max(0, item.currentStock + delta),
          batchNumber: record.batchNumber,
          expirationDate: record.expirationDate
        };
      })
    );
    this.closeMovementModal();
    this.feedbackMessage.set(
      `Movimiento de ${record.type} (${record.quantity} uds) registrado correctamente.`
    );
  }
}
