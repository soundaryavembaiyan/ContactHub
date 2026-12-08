import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Compose Message',
    loadComponent: () =>
      import('./features/compose-message/compose-message.component').then((m) => m.ComposeMessageComponent),
  },
  {
    path: 'contacts',
    title: 'Contacts',
    loadComponent: () => import('./features/contacts/contacts.component').then((m) => m.ContactsComponent),
  },
  { path: '**', redirectTo: '' },
];
