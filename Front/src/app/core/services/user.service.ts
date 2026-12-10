import { HttpClient, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { LoginRequest, SignUpRequest, User } from '../models/user.model';

/** Ce que renvoie une connexion réussie : l'utilisateur et son jeton d'accès. */
export interface LoginResult {
  user: User;
  token: string;
}

/** Appels à l'API des utilisateurs (api/src/routes/user.routes.ts). */
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/users`;

  /** GET {apiUrl}/users : liste des utilisateurs. */
  getAll(): Observable<User[]> {
    return this.http.get<User[]>(this.baseUrl);
  }

  /** POST {apiUrl}/users : crée un compte et renvoie l'utilisateur créé. */
  create(payload: SignUpRequest): Observable<User> {
    return this.http.post<User>(this.baseUrl, payload);
  }

  /** DELETE {apiUrl}/users/:id : supprime un utilisateur. */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  /**
   * POST {apiUrl}/users/login : vérifie les identifiants.
   * observe: 'response' donne la réponse complète, en-têtes compris : l'API y place le jeton
   * (« Authorization: Bearer <jeton> »), et l'utilisateur est dans le corps JSON.
   */
  login(credentials: LoginRequest): Observable<LoginResult> {
    return this.http
      .post<User>(`${this.baseUrl}/login`, credentials, { observe: 'response' })
      .pipe(map((res) => ({ user: res.body as User, token: readBearerToken(res) })));
  }
}

/**
 * Lit le jeton dans l'en-tête « Authorization: Bearer <jeton> » de la réponse.
 * Sans jeton, on ne peut rien faire de la connexion : on lève une erreur.
 */
function readBearerToken(res: HttpResponse<unknown>): string {
  const header = res.headers.get('Authorization') ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    throw new Error('Réponse de connexion sans jeton.');
  }
  return token;
}
