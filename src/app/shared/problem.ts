import { HttpErrorResponse } from '@angular/common/http';

/** A API devolve erros no formato ProblemDetail (RFC 9457). Aqui vira uma frase pro usuário. */
export function problemMessage(error: HttpErrorResponse, fallback = 'Algo deu errado. Tente de novo.'): string {
  const body = error?.error;
  if (body?.fields) {
    return Object.entries(body.fields).map(([campo, msg]) => `${campo}: ${msg}`).join(' • ');
  }
  return body?.detail ?? fallback;
}
