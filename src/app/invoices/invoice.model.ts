export type InvoiceStatus = 'FECHADA' | 'NFSE_EMITIDA' | 'NFSE_ERRO' | 'ENVIADA';

export interface InvoiceItem {
  projectId: number;
  projectName: string;
  hours: number;
  hourlyRate: number;
  amount: number;
}

export interface Invoice {
  id: number;
  clientId: number;
  clientName: string;
  referenceMonth: string;
  status: InvoiceStatus;
  totalHours: number;
  amount: number;
  issRate: number;
  issAmount: number;
  closedAt: string;
  closedBy: string;
  nfseNumber?: string;
  nfseVerificationCode?: string;
  nfseUrl?: string;
  nfseIssuedAt?: string;
  nfseError?: string;
  sentAt?: string;
  items: InvoiceItem[];
}

export interface InvoicePreview {
  clientId: number;
  month: string;
  items: InvoiceItem[];
  totalHours: number;
  amount: number;
  issAmount: number;
  alreadyClosed: boolean;
}
