import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideStore, Store } from '@ngxs/store';

import { environment } from '../../../environments/environment';
import { Login } from '../states/auth/auth.actions';
import { AuthState } from '../states/auth/auth.state';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let store: Store;
  const api = environment.apiUrl;
  const user = { id: 1, login: 'brook', nom: 'Ziegler', prenom: 'Romain', email: 'r@test.fr', role: 'utilisateur' as const };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        provideStore([AuthState]),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    store = TestBed.inject(Store);
  });

  afterEach(() => httpMock.verify());

  it('should add « Authorization: Bearer <jeton> » to our API when logged in', () => {
    store.dispatch(new Login(user, 'abc.def.ghi'));
    http.get(`${api}/pollutions`).subscribe();

    const req = httpMock.expectOne(`${api}/pollutions`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer abc.def.ghi');
  });

  it('should send nothing when nobody is logged in', () => {
    http.get(`${api}/pollutions`).subscribe();
    expect(httpMock.expectOne(`${api}/pollutions`).request.headers.has('Authorization')).toBe(false);
  });

  it('should never send the token to another site', () => {
    store.dispatch(new Login(user, 'abc.def.ghi'));
    http.get('https://data.geopf.fr/geocodage/search?q=Lyon').subscribe();

    const req = httpMock.expectOne((r) => r.url.startsWith('https://data.geopf.fr'));
    expect(req.request.headers.has('Authorization')).toBe(false);
  });

  it('should log out and open the login page when the API answers 401', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    store.dispatch(new Login(user, 'jeton-expire'));
    let status = 0;
    http.get(`${api}/pollutions`).subscribe({ error: (e) => (status = e.status) });

    httpMock.expectOne(`${api}/pollutions`).flush({ message: 'Jeton expiré' }, { status: 401, statusText: 'Unauthorized' });

    expect(store.selectSnapshot(AuthState.isAuthenticated)).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/connexion'], expect.anything());
    expect(status).toBe(401); // le composant reçoit quand même l'erreur
  });

  it('should leave a failed login alone (401 = wrong password)', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
    http.post(`${api}/users/login`, {}).subscribe({ error: () => undefined });

    const req = httpMock.expectOne(`${api}/users/login`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({ message: 'Login ou mot de passe incorrect.' }, { status: 401, statusText: 'Unauthorized' });
    expect(navigate).not.toHaveBeenCalled();
  });
});
