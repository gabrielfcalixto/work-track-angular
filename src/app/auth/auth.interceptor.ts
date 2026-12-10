import { Injectable } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Coloca o Bearer em toda requisição. Se a API responder 401 (access token venceu),
 * tenta renovar com o refresh token uma vez e repete a requisição.
 */
@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private auth: AuthService) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const isAuthCall = request.url.includes('/auth/');
    return next.handle(this.withToken(request)).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status !== 401 || isAuthCall) {
          return throwError(() => error);
        }
        return this.auth.refresh().pipe(
          switchMap(() => next.handle(this.withToken(request))),
          catchError(refreshError => {
            this.auth.logout();
            return throwError(() => refreshError);
          })
        );
      })
    );
  }

  private withToken(request: HttpRequest<any>): HttpRequest<any> {
    const token = this.auth.getAccessToken();
    return token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request;
  }
}
