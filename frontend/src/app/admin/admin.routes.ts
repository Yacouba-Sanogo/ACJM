import { Routes } from '@angular/router';
import { roleGuard } from '../core/auth.guard';

export const ADMIN_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./dashboard/dashboard').then((m) => m.DashboardPage), title: 'Tableau de bord | ACJM Admin' },
  { path: 'articles', loadComponent: () => import('./content/content-list').then((m) => m.ContentListPage), data: { kind: 'articles' }, title: 'Articles | ACJM Admin' },
  { path: 'articles/:id', loadComponent: () => import('./content/article-form').then((m) => m.ArticleFormPage), title: 'Article | ACJM Admin' },
  { path: 'projets', loadComponent: () => import('./content/content-list').then((m) => m.ContentListPage), data: { kind: 'projects' }, title: 'Projets | ACJM Admin' },
  { path: 'projets/:id', loadComponent: () => import('./content/project-form').then((m) => m.ProjectFormPage), title: 'Projet | ACJM Admin' },
  { path: 'activites', loadComponent: () => import('./content/content-list').then((m) => m.ContentListPage), data: { kind: 'activities' }, title: 'Activités | ACJM Admin' },
  { path: 'activites/:id', loadComponent: () => import('./content/activity-form').then((m) => m.ActivityFormPage), title: 'Activité | ACJM Admin' },
  { path: 'missions', loadComponent: () => import('./missions/missions-admin').then((m) => m.MissionsAdminPage), title: 'Missions | ACJM Admin' },
  { path: 'partenaires', loadComponent: () => import('./partners/partners-admin').then((m) => m.PartnersAdminPage), title: 'Partenaires | ACJM Admin' },
  { path: 'categories', loadComponent: () => import('./categories/categories-admin').then((m) => m.CategoriesAdminPage), title: 'Catégories | ACJM Admin' },
  { path: 'medias', loadComponent: () => import('./media/media-library').then((m) => m.MediaLibraryPage), title: 'Médias | ACJM Admin' },
  { path: 'messages', loadComponent: () => import('./messages/messages-admin').then((m) => m.MessagesAdminPage), title: 'Messages | ACJM Admin' },
  { path: 'adhesions', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./memberships/memberships-admin').then((m) => m.MembershipsAdminPage), title: 'Adhésions | ACJM Admin' },
  { path: 'utilisateurs', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./users/users-admin').then((m) => m.UsersAdminPage), title: 'Utilisateurs | ACJM Admin' },
  { path: 'parametres', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./settings/settings-admin').then((m) => m.SettingsAdminPage), title: 'Paramètres | ACJM Admin' },
  { path: 'journal', canActivate: [roleGuard('ADMIN')], loadComponent: () => import('./audit/audit-admin').then((m) => m.AuditAdminPage), title: 'Journal | ACJM Admin' },
  { path: 'profil', loadComponent: () => import('./profile/profile').then((m) => m.ProfilePage), title: 'Mon profil | ACJM Admin' },
];
