import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';
import { PublicLayout } from './layout/public-layout';

export const routes: Routes = [
  {
    path: '',
    component: PublicLayout,
    children: [
      { path: '', loadComponent: () => import('./features/home/home').then((m) => m.HomePage) },
      { path: 'a-propos', loadComponent: () => import('./features/about/about').then((m) => m.AboutPage) },
      { path: 'missions', loadComponent: () => import('./features/missions/missions').then((m) => m.MissionsPage) },
      { path: 'projets', loadComponent: () => import('./features/projects/projects').then((m) => m.ProjectsPage) },
      { path: 'projets/:slug', loadComponent: () => import('./features/projects/project-detail').then((m) => m.ProjectDetailPage) },
      { path: 'activites', loadComponent: () => import('./features/activities/activities').then((m) => m.ActivitiesPage) },
      { path: 'activites/:slug', loadComponent: () => import('./features/activities/activity-detail').then((m) => m.ActivityDetailPage) },
      { path: 'actualites', loadComponent: () => import('./features/news/news').then((m) => m.NewsPage) },
      { path: 'actualites/:slug', loadComponent: () => import('./features/news/article-detail').then((m) => m.ArticleDetailPage) },
      { path: 'galerie', loadComponent: () => import('./features/gallery/gallery').then((m) => m.GalleryPage) },
      { path: 'partenaires', loadComponent: () => import('./features/partners/partners').then((m) => m.PartnersPage) },
      { path: 'contact', loadComponent: () => import('./features/contact/contact').then((m) => m.ContactPage) },
      { path: 'adhesion', loadComponent: () => import('./features/membership/membership').then((m) => m.MembershipPage) },
      { path: 'confidentialite', loadComponent: () => import('./features/legal/legal').then((m) => m.PrivacyPage) },
      { path: 'mentions-legales', loadComponent: () => import('./features/legal/legal').then((m) => m.LegalPage) },
    ],
  },
  { path: 'admin/connexion', canActivate: [guestGuard], loadComponent: () => import('./admin/login/login').then((m) => m.LoginPage) },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadComponent: () => import('./admin/layout/admin-layout').then((m) => m.AdminLayout),
    loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  {
    path: '**',
    component: PublicLayout,
    children: [{ path: '', loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFoundPage) }],
  },
];
