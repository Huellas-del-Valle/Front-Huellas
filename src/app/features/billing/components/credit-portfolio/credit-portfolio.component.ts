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
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BillingService } from '../../services/billing.service';
import { CsvExportService } from '../../../../core/services/csv-export.service';
import {
  CreditAccount,
  CreditPaymentReceipt,
  PaymentMethod
} from '../../models/billing.model';

const DEMO_CREDITS: readonly CreditAccount[] = [
  {
    id: 'cred-demo-1',
    invoiceNumber: 'FAC-2026-0018',
    clientId: 'cli-001',
    clientName: 'Carlos Andrés Gómez',
    clientDocument: '1085290112',
    totalAmount: 180000,
    paidAmount: 60000,
    balance: 120000,
    dueDate: '2026-12-20'
  },
  {
    id: 'cred-demo-2',
    invoiceNumber: 'FAC-2026-0021',
    clientId: 'cli-002',
    clientName: 'María Fernanda López',
    clientDocument: '52890341',
    totalAmount: 135000,
    paidAmount: 50000,
    balance: 85000,
    dueDate: '2026-12-28'
  }
];

@Component({
  selector: 'app-credit-portfolio',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './credit-portfolio.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CreditPortfolioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly billingService = inject(BillingService);
  private readonly csvExportService = inject(CsvExportService);
  private readonly destroyRef = inject(DestroyRef);

  readonly credits = signal<readonly CreditAccount[]>([]);
  readonly searchTerm = signal<string>('');
  readonly isLoading = signal<boolean>(true);
  readonly selectedCredit = signal<CreditAccount | null>(null);
  readonly isSubmitting = signal<boolean>(false);
  readonly submitError = signal<string | null>(null);
  readonly lastReceipt = signal<CreditPaymentReceipt | null>(null);

  readonly paymentForm = this.fb.nonNullable.group({
    amount: [0, [Validators.required, Validators.min(1)]],
    method: ['EFECTIVO' as Exclude<PaymentMethod, 'CREDITO'>, [Validators.required]]
  });

  readonly filteredCredits = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    if (!q) return this.credits();
    return this.credits().filter(
      (c) =>
        c.clientName.toLowerCase().includes(q) ||
        c.clientDocument.toLowerCase().includes(q) ||
        c.invoiceNumber.toLowerCase().includes(q)
    );
  });

  readonly totalPortfolioBalance = computed(() =>
    this.credits().reduce((sum, c) => sum + c.balance, 0)
  );

  exportCreditsCsv(): void {
    this.csvExportService.exportToCsv(
      'huellas_cartera_creditos',
      [
        { header: 'Factura', key: 'invoiceNumber' },
        { header: 'Cliente', key: 'clientName' },
        { header: 'Documento', key: 'clientDocument' },
        { header: 'Valor Original', key: 'totalAmount' },
        { header: 'Saldo Pendiente', key: 'balance' },
        { header: 'Fecha Vencimiento', key: 'dueDate' },
        { header: 'Total Abonado', key: 'paidAmount' }
      ],
      this.filteredCredits()
    );
  }

  ngOnInit(): void {
    this.loadCredits();
  }

  loadCredits(): void {
    this.isLoading.set(true);
    this.billingService
      .getCredits()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.credits.set(list);
          this.isLoading.set(false);
        },
        error: () => {
          this.credits.set(DEMO_CREDITS);
          this.isLoading.set(false);
        }
      });
  }

  openPaymentDialog(credit: CreditAccount): void {
    this.selectedCredit.set(credit);
    this.submitError.set(null);
    this.paymentForm.reset({
      amount: credit.balance,
      method: 'EFECTIVO'
    });
  }

  closePaymentDialog(): void {
    this.selectedCredit.set(null);
  }

  exceedsBalance(): boolean {
    const target = this.selectedCredit();
    if (!target) return false;
    const amount = Number(this.paymentForm.controls.amount.value) || 0;
    return amount > target.balance;
  }

  onSubmitPayment(): void {
    const target = this.selectedCredit();
    if (!target || this.paymentForm.invalid || this.exceedsBalance()) {
      this.paymentForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.submitError.set(null);

    const raw = this.paymentForm.getRawValue();
    const amount = Number(raw.amount);

    this.billingService
      .registerCreditPayment(target.id, { amount, method: raw.method })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (receipt) => {
          this.credits.update((list) =>
            list.map((c) =>
              c.id === target.id
                ? {
                    ...c,
                    paidAmount: c.paidAmount + receipt.amountPaid,
                    balance: receipt.newBalance
                  }
                : c
            )
          );
          this.isSubmitting.set(false);
          this.lastReceipt.set(receipt);
          this.closePaymentDialog();
        },
        error: () => {
          const newBalance = Math.max(0, target.balance - amount);
          const localReceipt: CreditPaymentReceipt = {
            paymentId: `REC-${Date.now().toString().slice(-4)}`,
            creditId: target.id,
            amountPaid: amount,
            newBalance,
            method: raw.method,
            paidAt: new Date().toISOString()
          };
          this.credits.update((list) =>
            list.map((c) =>
              c.id === target.id
                ? {
                    ...c,
                    paidAmount: c.paidAmount + amount,
                    balance: newBalance
                  }
                : c
            )
          );
          this.isSubmitting.set(false);
          this.lastReceipt.set(localReceipt);
          this.closePaymentDialog();
        }
      });
  }

  printReceipt(): void {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  }
}
