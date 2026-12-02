import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AttachmentUploaderComponent } from '../attachment-uploader/attachment-uploader.component';

@Component({
  selector: 'app-medical-attachments-page',
  standalone: true,
  imports: [CommonModule, RouterLink, AttachmentUploaderComponent],
  template: `
    <div class="max-w-5xl mx-auto space-y-6">
      <div class="rounded-2xl bg-white p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div class="flex items-center gap-3">
          <a
            routerLink="/medical-records"
            class="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-pine-700 hover:text-pine-700 transition-colors shrink-0"
            title="Volver a Historia Clínica"
            data-testid="back-to-medical-records-btn">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </a>
          <div>
            <span class="text-xs font-bold uppercase tracking-wider text-pine-700">Historia Clínica Digital • CU09</span>
            <h1 class="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight mt-0.5">
              Gestión de Exámenes y Resultados Clínicos
            </h1>
          </div>
        </div>
        <span class="rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-xs font-semibold text-slate-600 self-start sm:self-auto">
          Atención: {{ recordId() }}
        </span>
      </div>

      <app-attachment-uploader [recordId]="recordId()" />
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MedicalAttachmentsPageComponent {
  private readonly route = inject(ActivatedRoute);

  readonly recordId = computed(
    () => this.route.snapshot.paramMap.get('recordId') || 'demo-record-001'
  );
}
