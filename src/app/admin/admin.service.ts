import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AdminMetrics {
  activeUsers: number;
  totalUsers: number;
  projectsByStatus: Record<string, number>;
  hoursThisMonth: number;
  hoursLastMonth: number;
  billedLastMonth: number;
  invoicesByStatus: Record<string, number>;
  outboxPending: number;
}

export interface AuditEntry {
  id: number;
  occurredAt: string;
  actor: string;
  action: string;
  entity: string;
  entityId?: string;
  requestId?: string;
}

export interface OutboxEvent {
  id: string;
  aggregateType: string;
  aggregateId: string;
  eventType: string;
  createdAt: string;
  publishedAt?: string;
  attempts: number;
  lastError?: string;
}

export interface Page<T> {
  content: T[];
  page: { size: number; number: number; totalElements: number; totalPages: number };
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private apiUrl = `${environment.apiUrl}/admin`;

  constructor(private http: HttpClient) {}

  metrics(): Observable<AdminMetrics> {
    return this.http.get<AdminMetrics>(`${this.apiUrl}/metrics`);
  }

  audit(page: number, size: number, actor?: string, entity?: string): Observable<Page<AuditEntry>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (actor) params = params.set('actor', actor);
    if (entity) params = params.set('entity', entity);
    return this.http.get<Page<AuditEntry>>(`${this.apiUrl}/audit`, { params });
  }

  events(): Observable<OutboxEvent[]> {
    return this.http.get<OutboxEvent[]>(`${this.apiUrl}/events`);
  }

  runMonthlyClosing(month?: string): Observable<{ month: string; invoicesClosed: number }> {
    const params = month ? new HttpParams().set('month', month) : undefined;
    return this.http.post<{ month: string; invoicesClosed: number }>(`${this.apiUrl}/jobs/monthly-closing`, {}, { params });
  }

  runDeadlineAlerts(): Observable<{ emailsQueued: number }> {
    return this.http.post<{ emailsQueued: number }>(`${this.apiUrl}/jobs/deadline-alerts`, {});
  }
}
