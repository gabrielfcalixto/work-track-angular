import { TestBed } from '@angular/core/testing';
import { HTTP_INTERCEPTORS, HttpClient, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

describe('AuthInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let auth: AuthService;
  const api = environment.apiUrl;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }
      ]
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    auth.saveTokens({ token: 'velho', refreshToken: 'r1', expiresIn: 900 });
  });

  afterEach(() => {
    backend.verify();
    localStorage.clear();
  });

  it('manda o Bearer em toda requisição', () => {
    http.get(`${api}/project`).subscribe();
    const req = backend.expectOne(`${api}/project`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer velho');
    req.flush([]);
  });

  it('no 401 renova o token e repete a requisição com o token novo', () => {
    let resposta: unknown;
    http.get(`${api}/project`).subscribe(r => (resposta = r));

    backend.expectOne(`${api}/project`).flush(null, { status: 401, statusText: 'Unauthorized' });
    const refresh = backend.expectOne(`${api}/auth/refresh`);
    expect(refresh.request.body).toEqual({ refreshToken: 'r1' });
    refresh.flush({ token: 'novo', refreshToken: 'r2', expiresIn: 900 });

    const repetida = backend.expectOne(`${api}/project`);
    expect(repetida.request.headers.get('Authorization')).toBe('Bearer novo');
    repetida.flush(['ok']);

    expect(resposta).toEqual(['ok']);
    expect(localStorage.getItem('refreshToken')).toBe('r2');
  });

  it('duas requisições com 401 ao mesmo tempo disparam um refresh só', () => {
    http.get(`${api}/project`).subscribe();
    http.get(`${api}/task`).subscribe();

    backend.expectOne(`${api}/project`).flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne(`${api}/task`).flush(null, { status: 401, statusText: 'Unauthorized' });

    // se o refresh rodasse duas vezes, o segundo usaria um token já rotacionado e derrubaria a sessão
    backend.expectOne(`${api}/auth/refresh`).flush({ token: 'novo', refreshToken: 'r2', expiresIn: 900 });
    backend.expectOne(`${api}/project`).flush([]);
    backend.expectOne(`${api}/task`).flush([]);
  });

  it('se o refresh falhar, desloga e limpa os tokens', () => {
    const logout = spyOn(auth, 'logout').and.callThrough();
    let erro: any;
    http.get(`${api}/project`).subscribe({ error: e => (erro = e) });

    backend.expectOne(`${api}/project`).flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne(`${api}/auth/refresh`).flush(null, { status: 401, statusText: 'Unauthorized' });
    backend.expectOne(`${api}/auth/logout`).flush(null);

    expect(logout).toHaveBeenCalled();
    expect(erro.status).toBe(401);
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('não tenta renovar quando o 401 vem do próprio login', () => {
    let erro: any;
    http.post(`${api}/auth/login`, {}).subscribe({ error: e => (erro = e) });
    backend.expectOne(`${api}/auth/login`).flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(erro.status).toBe(401);
  });
});
