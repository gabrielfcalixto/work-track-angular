import { Component, OnDestroy, OnInit } from '@angular/core';
import { MessageService } from 'primeng/api';
import { Subscription, interval } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { Client } from '../clients/client.model';
import { ClientsService } from '../clients/clients.service';
import { problemMessage } from '../shared/problem';
import { Invoice, InvoicePreview, InvoiceStatus } from './invoice.model';
import { InvoicesService } from './invoices.service';

const STATUS_LABEL: Record<InvoiceStatus, string> = {
  FECHADA: 'Emitindo NFS-e',
  NFSE_EMITIDA: 'Enviando e-mail',
  NFSE_ERRO: 'Erro na NFS-e',
  ENVIADA: 'Enviada'
};

@Component({
  selector: 'app-invoices',
  templateUrl: './invoices.component.html',
  styleUrls: ['./invoices.component.scss'],
  providers: [MessageService]
})
export class InvoicesComponent implements OnInit, OnDestroy {
  invoices: Invoice[] = [];
  clients: Client[] = [];
  statusOptions = Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }));
  statusFilter: InvoiceStatus | null = null;
  monthFilter = '';

  closeVisible = false;
  closeClientId: number | null = null;
  closeMonth = this.lastMonth();
  preview: InvoicePreview | null = null;
  closing = false;
  private idempotencyKey = '';

  detail: Invoice | null = null;
  isAdmin = false;
  private polling?: Subscription;

  constructor(
    private service: InvoicesService,
    private clientsService: ClientsService,
    private messages: MessageService,
    auth: AuthService
  ) {
    this.isAdmin = auth.hasRole('ADMIN');
  }

  ngOnInit(): void {
    this.load();
    this.clientsService.list().subscribe(c => (this.clients = c));
  }

  ngOnDestroy(): void {
    this.polling?.unsubscribe();
  }

  load(): void {
    this.service.list(this.statusFilter, this.monthFilter || null).subscribe(list => {
      this.invoices = list;
      this.watchPending();
    });
  }

  label(status: InvoiceStatus): string {
    return STATUS_LABEL[status];
  }

  severity(status: InvoiceStatus): 'success' | 'info' | 'warning' | 'danger' {
    return { ENVIADA: 'success', NFSE_EMITIDA: 'info', FECHADA: 'warning', NFSE_ERRO: 'danger' }[status] as any;
  }

  openClose(): void {
    this.preview = null;
    this.closeClientId = null;
    this.closeMonth = this.lastMonth();
    // uma chave por "intenção de fechar"; reenvios usam a mesma
    this.idempotencyKey = crypto.randomUUID();
    this.closeVisible = true;
  }

  loadPreview(): void {
    if (!this.closeClientId || !this.closeMonth) return;
    this.service.preview(this.closeClientId, this.closeMonth).subscribe({
      next: p => (this.preview = p),
      error: err => this.messages.add({ severity: 'error', summary: 'Erro', detail: problemMessage(err) })
    });
  }

  confirmClose(): void {
    if (!this.closeClientId) return;
    this.closing = true;
    this.service.close(this.closeClientId, this.closeMonth, this.idempotencyKey).subscribe({
      next: invoice => {
        this.closing = false;
        this.closeVisible = false;
        this.messages.add({
          severity: 'success',
          summary: `Fatura ${invoice.id} fechada`,
          detail: 'A NFS-e e o e-mail saem em segundo plano. Acompanhe o status na lista.'
        });
        this.load();
      },
      error: err => {
        this.closing = false;
        this.messages.add({ severity: 'error', summary: 'Não fechou', detail: problemMessage(err) });
      }
    });
  }

  openDetail(invoice: Invoice): void {
    this.service.get(invoice.id).subscribe(full => (this.detail = full));
  }

  downloadPdf(invoice: Invoice): void {
    this.service.pdf(invoice.id).subscribe(blob => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fatura-${invoice.id}-${invoice.referenceMonth}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  retry(invoice: Invoice): void {
    this.service.retryNfse(invoice.id).subscribe({
      next: () => {
        this.messages.add({ severity: 'info', summary: 'Reenviando para emissão' });
        this.load();
      },
      error: err => this.messages.add({ severity: 'error', summary: 'Erro', detail: problemMessage(err) })
    });
  }

  /** Enquanto tiver fatura no meio do caminho, atualiza a lista a cada 3s (por até 1 minuto). */
  private watchPending(): void {
    this.polling?.unsubscribe();
    const pending = this.invoices.some(i => i.status === 'FECHADA' || i.status === 'NFSE_EMITIDA');
    if (!pending) return;
    let ticks = 0;
    this.polling = interval(3000).subscribe(() => {
      if (++ticks > 20) {
        this.polling?.unsubscribe();
        return;
      }
      this.service.list(this.statusFilter, this.monthFilter || null).subscribe(list => {
        this.invoices = list;
        if (!list.some(i => i.status === 'FECHADA' || i.status === 'NFSE_EMITIDA')) {
          this.polling?.unsubscribe();
        }
      });
    });
  }

  private lastMonth(): string {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
}
