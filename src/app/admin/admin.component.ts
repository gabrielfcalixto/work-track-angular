import { Component, OnInit } from '@angular/core';
import { MessageService } from 'primeng/api';
import { TableLazyLoadEvent } from 'primeng/table';
import { problemMessage } from '../shared/problem';
import { AdminMetrics, AdminService, AuditEntry, OutboxEvent } from './admin.service';

@Component({
  selector: 'app-admin',
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.scss'],
  providers: [MessageService]
})
export class AdminComponent implements OnInit {
  metrics?: AdminMetrics;
  invoiceChart: any;
  projectChart: any;
  doughnutOptions = { plugins: { legend: { position: 'bottom' } }, maintainAspectRatio: false };
  barOptions = { plugins: { legend: { display: false } }, maintainAspectRatio: false, scales: { y: { ticks: { precision: 0 } } } };
  private palette = ['#14b8a6', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

  audit: AuditEntry[] = [];
  auditTotal = 0;
  auditRows = 15;
  auditLoading = false;
  actorFilter = '';
  entityFilter = '';
  private lastAuditPage = 0;

  events: OutboxEvent[] = [];

  closingMonth = '';
  runningJob = false;

  constructor(private admin: AdminService, private messages: MessageService) {}

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.admin.metrics().subscribe(m => {
      this.metrics = m;
      this.invoiceChart = this.chart(m.invoicesByStatus);
      this.projectChart = this.chart(m.projectsByStatus);
    });
    this.admin.events().subscribe(e => (this.events = e));
    this.loadAudit({ first: this.lastAuditPage * this.auditRows, rows: this.auditRows });
  }

  loadAudit(event: TableLazyLoadEvent): void {
    const rows = event.rows ?? this.auditRows;
    this.lastAuditPage = Math.floor((event.first ?? 0) / rows);
    this.auditLoading = true;
    this.admin.audit(this.lastAuditPage, rows, this.actorFilter, this.entityFilter).subscribe(page => {
      this.audit = page.content;
      this.auditTotal = page.page.totalElements;
      this.auditLoading = false;
    });
  }

  runClosing(): void {
    this.runningJob = true;
    this.admin.runMonthlyClosing(this.closingMonth || undefined).subscribe({
      next: r => {
        this.runningJob = false;
        this.messages.add({
          severity: 'success',
          summary: `Fechamento de ${r.month}`,
          detail: `${r.invoicesClosed} fatura(s) criada(s)`
        });
        this.refresh();
      },
      error: err => {
        this.runningJob = false;
        this.messages.add({ severity: 'error', summary: 'Erro', detail: problemMessage(err) });
      }
    });
  }

  runAlerts(): void {
    this.admin.runDeadlineAlerts().subscribe(r =>
      this.messages.add({ severity: 'info', summary: 'Alertas de prazo', detail: `${r.emailsQueued} e-mail(s) na fila` })
    );
  }

  private chart(data: Record<string, number>) {
    const labels = Object.keys(data).map(k => k.replace(/_/g, ' ').toLowerCase());
    return { labels, datasets: [{ label: 'Quantidade', data: Object.values(data), backgroundColor: this.palette }] };
  }
}
