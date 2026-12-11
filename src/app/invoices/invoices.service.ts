import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Invoice, InvoicePreview, InvoiceStatus } from './invoice.model';

@Injectable({ providedIn: 'root' })
export class InvoicesService {
  private apiUrl = `${environment.apiUrl}/invoices`;

  constructor(private http: HttpClient) {}

  list(status?: InvoiceStatus | null, month?: string | null): Observable<Invoice[]> {
    let params = new HttpParams();
    if (status) params = params.set('status', status);
    if (month) params = params.set('month', month);
    return this.http.get<Invoice[]>(this.apiUrl, { params });
  }

  get(id: number): Observable<Invoice> {
    return this.http.get<Invoice>(`${this.apiUrl}/${id}`);
  }

  preview(clientId: number, month: string): Observable<InvoicePreview> {
    return this.http.get<InvoicePreview>(`${this.apiUrl}/preview`, { params: { clientId, month } });
  }

  /**
   * A mesma chave vai em todas as tentativas do mesmo fechamento.
   * Se o usuário clicar duas vezes ou a rede repetir a requisição, a API devolve a mesma fatura.
   */
  close(clientId: number, month: string, idempotencyKey: string): Observable<Invoice> {
    return this.http.post<Invoice>(`${this.apiUrl}/close`, { clientId, month }, {
      headers: new HttpHeaders({ 'Idempotency-Key': idempotencyKey })
    });
  }

  retryNfse(id: number): Observable<Invoice> {
    return this.http.post<Invoice>(`${this.apiUrl}/${id}/retry-nfse`, {});
  }

  pdf(id: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/pdf`, { responseType: 'blob' });
  }
}
