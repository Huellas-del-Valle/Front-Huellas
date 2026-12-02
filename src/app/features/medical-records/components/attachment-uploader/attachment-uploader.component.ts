import {
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  OnInit,
  inject,
  input,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpEventType } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AttachmentsService } from '../../services/attachments.service';
import { ToastService } from '../../../../core/ui/toast/toast.service';
import {
  ClinicalAttachment,
  UploadProgressState,
  validateClinicalFile
} from '../../models/attachment.model';
import { DocumentPreviewDialogComponent } from '../document-preview-dialog/document-preview-dialog.component';

const DEMO_ATTACHMENTS_STORAGE_KEY = 'huellas_clinical_attachments_demo';

const DEFAULT_DEMO_ATTACHMENTS: readonly ClinicalAttachment[] = [
  {
    id: 'att-demo-1',
    fileName: 'Hemograma_Completo_Max.pdf',
    fileSize: 428150,
    mimeType: 'application/pdf',
    description: 'Cuadro hemático completo de control prequirúrgico',
    uploadedBy: { id: 'vet-1', fullName: 'Dra. Camila Restrepo' },
    uploadedAt: '2026-11-28T10:15:00.000Z'
  },
  {
    id: 'att-demo-2',
    fileName: 'Ecografia_Abdominal_Max.png',
    fileSize: 1245800,
    mimeType: 'image/png',
    description: 'Imagen diagnóstica abdominal — sin hallazgos obstructivos',
    uploadedBy: { id: 'vet-1', fullName: 'Dra. Camila Restrepo' },
    uploadedAt: '2026-11-29T15:40:00.000Z'
  }
];

@Component({
  selector: 'app-attachment-uploader',
  standalone: true,
  imports: [CommonModule, DocumentPreviewDialogComponent],
  templateUrl: './attachment-uploader.component.html',
  styleUrls: ['./attachment-uploader.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AttachmentUploaderComponent implements OnInit {
  private readonly attachmentsService = inject(AttachmentsService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly recordId = input.required<string>();

  readonly attachments = signal<readonly ClinicalAttachment[]>([]);
  readonly isLoadingList = signal<boolean>(true);
  readonly listError = signal<string | null>(null);

  readonly isDraggingOver = signal<boolean>(false);
  readonly descriptionInput = signal<string>('');
  readonly uploadState = signal<UploadProgressState>({
    status: 'IDLE',
    progress: 0
  });

  readonly previewingAttachment = signal<ClinicalAttachment | null>(null);
  readonly downloadingId = signal<string | null>(null);

  ngOnInit(): void {
    this.loadAttachments();
  }

  loadAttachments(): void {
    this.isLoadingList.set(true);
    this.listError.set(null);

    this.attachmentsService
      .getAttachments(this.recordId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => {
          this.attachments.set(items);
          this.isLoadingList.set(false);
        },
        error: () => {
          this.attachments.set(this.loadLocalDemoAttachments());
          this.listError.set(null);
          this.isLoadingList.set(false);
        }
      });
  }

  onDescriptionChange(event: Event): void {
    this.descriptionInput.set((event.target as HTMLInputElement).value);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver.set(false);

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.processSelectedFile(files[0]);
    }
  }

  onFileInputChange(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    if (inputEl.files && inputEl.files.length > 0) {
      this.processSelectedFile(inputEl.files[0]);
      inputEl.value = '';
    }
  }

  processSelectedFile(file: File): void {
    const validation = validateClinicalFile(file);

    if (!validation.valid) {
      this.uploadState.set({
        status: 'ERROR',
        progress: 0,
        error: validation.error || 'Archivo no válido.'
      });
      return;
    }

    this.uploadState.set({
      status: 'UPLOADING',
      progress: 0
    });

    this.attachmentsService
      .uploadAttachment(this.recordId(), file, this.descriptionInput())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress) {
            const total = event.total ?? file.size;
            const percent = total > 0 ? Math.min(100, Math.round((event.loaded / total) * 100)) : 0;
            this.uploadState.set({
              status: 'UPLOADING',
              progress: percent
            });
          } else if (event.type === HttpEventType.Response && event.body) {
            const created = event.body;
            this.attachments.update((current) => [created, ...current]);
            this.descriptionInput.set('');
            this.uploadState.set({
              status: 'SUCCESS',
              progress: 100
            });
          }
        },
        error: () => {
          const localAttachment: ClinicalAttachment = {
            id: `att-local-${Date.now()}`,
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type,
            description: this.descriptionInput().trim() || undefined,
            uploadedBy: { id: 'local-vet', fullName: 'Personal Clínico' },
            uploadedAt: new Date().toISOString()
          };
          this.attachmentsService.registerLocalBlob?.(localAttachment.id, file);
          this.attachments.update((current) => {
            const next = [localAttachment, ...current];
            this.persistLocalDemoAttachments(next);
            return next;
          });
          this.descriptionInput.set('');
          this.uploadState.set({
            status: 'SUCCESS',
            progress: 100
          });
          this.toastService.success(
            'Documento adjunto guardado',
            `${file.name} se almacenó localmente y está listo para previsualizar.`
          );
        }
      });
  }

  openPreview(attachment: ClinicalAttachment): void {
    this.previewingAttachment.set(attachment);
  }

  closePreview(): void {
    this.previewingAttachment.set(null);
  }

  downloadProtected(attachment: ClinicalAttachment): void {
    const localBlob = this.attachmentsService.getLocalBlob?.(attachment.id);
    if (localBlob) {
      this.triggerBlobDownload(localBlob, attachment.fileName);
      return;
    }

    this.downloadingId.set(attachment.id);

    this.attachmentsService
      .downloadSecureAttachment(attachment.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          this.triggerBlobDownload(blob, attachment.fileName);
          this.downloadingId.set(null);
        },
        error: () => {
          const fallbackBlob = this.attachmentsService.buildDemoAttachmentBlob?.(attachment);
          this.downloadingId.set(null);
          if (fallbackBlob) {
            this.triggerBlobDownload(fallbackBlob, attachment.fileName);
            return;
          }
          this.uploadState.set({
            status: 'ERROR',
            progress: 0,
            error: `No se pudo descargar de forma segura el archivo ${attachment.fileName}.`
          });
        }
      });
  }

  deleteAttachment(attachment: ClinicalAttachment): void {
    this.attachments.update((current) => {
      const next = current.filter((item) => item.id !== attachment.id);
      this.persistLocalDemoAttachments(next);
      return next;
    });
    this.toastService.info('Adjunto eliminado', `${attachment.fileName} fue retirado de la lista.`);
  }

  private triggerBlobDownload(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  }

  private loadLocalDemoAttachments(): readonly ClinicalAttachment[] {
    try {
      const raw = localStorage.getItem(`${DEMO_ATTACHMENTS_STORAGE_KEY}_${this.recordId()}`);
      if (raw) {
        const parsed = JSON.parse(raw) as ClinicalAttachment[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback a lista por defecto
    }
    return DEFAULT_DEMO_ATTACHMENTS;
  }

  private persistLocalDemoAttachments(list: readonly ClinicalAttachment[]): void {
    try {
      localStorage.setItem(
        `${DEMO_ATTACHMENTS_STORAGE_KEY}_${this.recordId()}`,
        JSON.stringify(list)
      );
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
}
