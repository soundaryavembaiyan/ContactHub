import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Contact, ContactPayload } from './contact.model';

export const API_URL = 'https://65c0cfa6dc74300bce8cc64d.mockapi.io/Contact/profile';

@Injectable({ providedIn: 'root' })
export class ContactService {
  private readonly http = inject(HttpClient);

  /** GET /Contact/profile */
  getAll(): Observable<Contact[]> {
    return this.http.get<Contact[]>(API_URL);
  }

  /** GET /Contact/profile/:id */
  getById(id: string): Observable<Contact> {
    return this.http.get<Contact>(`${API_URL}/${encodeURIComponent(id)}`);
  }

  /** POST /Contact/profile */
  create(body: ContactPayload): Observable<Contact> {
    return this.http.post<Contact>(API_URL, body);
  }

  /** PUT /Contact/profile/:id */
  update(id: string, body: ContactPayload): Observable<Contact> {
    return this.http.put<Contact>(`${API_URL}/${encodeURIComponent(id)}`, body);
  }

  /** DELETE /Contact/profile/:id */
  delete(id: string): Observable<Contact> {
    return this.http.delete<Contact>(`${API_URL}/${encodeURIComponent(id)}`);
  }
}
