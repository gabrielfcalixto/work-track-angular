import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, shareReplay, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface TokenResponse {
  token: string;
  refreshToken: string;
  expiresIn: number;
}

const ACCESS_KEY = 'token';
const REFRESH_KEY = 'refreshToken';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = `${environment.apiUrl}/auth`;
  // se várias requisições tomarem 401 juntas, só uma chama o /refresh e as outras esperam
  private refreshInFlight$: Observable<TokenResponse> | null = null;

  constructor(private router: Router, private http: HttpClient) {}

  saveTokens(tokens: TokenResponse): void {
    localStorage.setItem(ACCESS_KEY, tokens.token);
    localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
  }

  getAccessToken(): string | null {
    return localStorage.getItem(ACCESS_KEY);
  }

  refresh(): Observable<TokenResponse> {
    if (!this.refreshInFlight$) {
      const refreshToken = localStorage.getItem(REFRESH_KEY) ?? '';
      this.refreshInFlight$ = this.http
        .post<TokenResponse>(`${this.apiUrl}/refresh`, { refreshToken })
        .pipe(
          tap(tokens => this.saveTokens(tokens)),
          finalize(() => (this.refreshInFlight$ = null)),
          shareReplay(1)
        );
    }
    return this.refreshInFlight$;
  }

  getLoggedUser(): any {
    const payload = this.decode();
    if (!payload?.id || !payload?.role) return null;
    return {
      id: payload.id,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      username: payload.sub,
      joinDate: payload.joinDate
    };
  }

  getUserId(): number | null {
    return this.getLoggedUser()?.id ?? null;
  }

  getUserRole(): string | null {
    return this.decode()?.role ?? null;
  }

  hasRole(...roles: string[]): boolean {
    const role = this.getUserRole();
    return !!role && roles.includes(role);
  }

  logout(): void {
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    if (refreshToken) {
      // revoga no servidor; se falhar, tudo bem, o token expira sozinho
      this.http.post(`${this.apiUrl}/logout`, { refreshToken }).subscribe({ error: () => {} });
    }
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    this.router.navigate(['/login']);
  }

  /** Sessão continua válida se houver refresh token, mesmo com o access token vencido. */
  isTokenExpired(): boolean {
    if (localStorage.getItem(REFRESH_KEY)) return false;
    const payload = this.decode();
    return !payload || payload.exp * 1000 < Date.now();
  }

  generatePasswordResetCode(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/generate-reset-code`, { email });
  }

  resetPassword(email: string, code: string, newPassword: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/reset-password`, { email, code, newPassword });
  }

  private decode(): any {
    const token = this.getAccessToken();
    if (!token) return null;
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(decodeURIComponent(escape(atob(base64))));
    } catch {
      return null;
    }
  }
}
