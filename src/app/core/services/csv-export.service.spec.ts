import { TestBed } from '@angular/core/testing';
import { CsvExportService } from './csv-export.service';
import { ToastService } from '../ui/toast/toast.service';

interface SampleExportRow {
  readonly sku: string;
  readonly name: string;
  readonly price: number;
}

describe('CsvExportService', () => {
  let service: CsvExportService;
  let toastService: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [CsvExportService, ToastService]
    });
    service = TestBed.inject(CsvExportService);
    toastService = TestBed.inject(ToastService);
  });

  afterEach(() => {
    toastService.clearAll();
  });

  it('debe generar CSV con BOM UTF-8, separador ";" y escapar caracteres especiales', () => {
    const rows: readonly SampleExportRow[] = [
      { sku: 'MED-01', name: 'Amoxicilina 500mg; "Uso Veterinario"', price: 25000 },
      { sku: 'VAC-02', name: 'Vacuna Ñandú $100', price: 45000 }
    ];

    const csv = service.exportToCsv(
      'huellas_test',
      [
        { header: 'SKU', key: 'sku' },
        { header: 'Producto', key: 'name' },
        { header: 'Precio', key: 'price' }
      ],
      rows
    );

    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('SKU;Producto;Precio');
    expect(csv).toContain('"Amoxicilina 500mg; ""Uso Veterinario"""');
    expect(csv).toContain('Vacuna Ñandú $100');
    expect(toastService.toasts().length).toBe(1);
    expect(toastService.toasts()[0].type).toBe('success');
  });
});
