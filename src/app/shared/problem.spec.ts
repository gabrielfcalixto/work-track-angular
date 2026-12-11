import { HttpErrorResponse } from '@angular/common/http';
import { problemMessage } from './problem';

describe('problemMessage', () => {
  it('usa o detail do ProblemDetail', () => {
    const err = new HttpErrorResponse({ status: 422, error: { detail: 'CNPJ inválido.' } });
    expect(problemMessage(err)).toBe('CNPJ inválido.');
  });

  it('junta os erros de validação por campo', () => {
    const err = new HttpErrorResponse({ status: 400, error: { detail: 'x', fields: { email: 'inválido', name: 'obrigatório' } } });
    expect(problemMessage(err)).toBe('email: inválido • name: obrigatório');
  });

  it('cai no texto padrão quando a resposta não tem corpo (ex.: API fora do ar)', () => {
    const err = new HttpErrorResponse({ status: 0 });
    expect(problemMessage(err)).toBe('Algo deu errado. Tente de novo.');
  });
});
