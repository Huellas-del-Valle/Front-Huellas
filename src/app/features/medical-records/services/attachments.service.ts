import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ClinicalAttachment } from '../models/attachment.model';

@Injectable({
  providedIn: 'root'
})
export class AttachmentsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;
  private readonly localBlobs = new Map<string, Blob>();

  registerLocalBlob(attachmentId: string, blob: Blob): void {
    this.localBlobs.set(attachmentId, blob);
  }

  getLocalBlob(attachmentId: string): Blob | null {
    return this.localBlobs.get(attachmentId) ?? null;
  }

  buildDemoAttachmentBlob(attachment: ClinicalAttachment): Blob {
    const existing = this.localBlobs.get(attachment.id);
    if (existing) {
      return existing;
    }

    if (attachment.mimeType === 'application/pdf') {
      const text = `%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R >> endobj\n4 0 obj << /Length 44 >> stream\nBT /F1 14 Tf 72 740 Td (${attachment.fileName}) Tj ET\nendstream endobj\nxref\n0 5\n0000000000 65535 f \ntrailer << /Size 5 /Root 1 0 R >>\nstartxref\n0\n%%EOF`;
      return new Blob([text], { type: 'application/pdf' });
    }

    // Minimal 1x1 PNG fallback for image demo items
    const pngBytes = new Uint8Array([
      137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1,
      0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 11, 73, 68, 65, 84,
      8, 215, 99, 96, 0, 2, 0, 0, 5, 0, 1, 226, 38, 5, 155, 0, 0, 0, 0, 73, 69,
      78, 68, 174, 66, 96, 130
    ]);
    return new Blob([pngBytes], { type: attachment.mimeType || 'image/png' });
  }

  uploadAttachment(
    recordId: string,
    file: File,
    description?: string
  ): Observable<HttpEvent<ClinicalAttachment>> {
    const formData = new FormData();
    formData.append('file', file, file.name);

    if (description && description.trim().length > 0) {
      formData.append('description', description.trim());
    }

    return this.http.post<ClinicalAttachment>(
      `${this.apiUrl}/medical-records/${encodeURIComponent(recordId)}/attachments`,
      formData,
      {
        reportProgress: true,
        observe: 'events'
      }
    );
  }

  getAttachments(recordId: string): Observable<ClinicalAttachment[]> {
    return this.http.get<ClinicalAttachment[]>(
      `${this.apiUrl}/medical-records/${encodeURIComponent(recordId)}/attachments`
    );
  }

  downloadSecureAttachment(attachmentId: string): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/attachments/secure/${encodeURIComponent(attachmentId)}`,
      {
        responseType: 'blob'
      }
    );
  }
}
