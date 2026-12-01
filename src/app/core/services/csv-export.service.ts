import { Injectable, inject } from '@angular/core';
import { ToastService } from '../ui/toast/toast.service';

export interface CsvColumnDef<T extends object> {
  readonly header: string;
  readonly key?: keyof T;
  readonly formatter?: (row: T) => string | number | boolean | null | undefined;
}

@Injectable({
  providedIn: 'root'
})
export class CsvExportService {
  private readonly toastService = inject(ToastService);

  exportToCsv<T extends object>(
    filename: string,
    columns: readonly CsvColumnDef<T>[],
    rows: readonly T[]
  ): string {
    const separator = ';';
    const headerLine = columns.map((col) => this.escapeCell(col.header, separator)).join(separator);

    const dataLines = rows.map((row) =>
      columns
        .map((col) => {
          const rawValue = col.formatter
            ? col.formatter(row)
            : col.key !== undefined
              ? row[col.key]
              : '';
          return this.escapeCell(rawValue, separator);
        })
        .join(separator)
    );

    const csvContent = '\uFEFF' + [headerLine, ...dataLines].join('\r\n');
    const dateSuffix = new Date().toISOString().split('T')[0];
    const cleanBase = filename.replace(/\.csv$/i, '');
    const finalFilename = cleanBase.endsWith(dateSuffix)
      ? `${cleanBase}.csv`
      : `${cleanBase}_${dateSuffix}.csv`;

    this.triggerBrowserDownload(finalFilename, csvContent);
    this.toastService.success(
      'Exportación completada',
      `Archivo "${finalFilename}" generado (${rows.length} registro(s)).`
    );

    return csvContent;
  }

  private escapeCell(value: unknown, separator: string): string {
    if (value === null || value === undefined) {
      return '';
    }
    const text = String(value).replace(/\r?\n/g, ' ');
    if (
      text.includes('"') ||
      text.includes(separator) ||
      text.includes(',')
    ) {
      return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
  }

  private triggerBrowserDownload(filename: string, content: string): void {
    if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      return;
    }
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}
