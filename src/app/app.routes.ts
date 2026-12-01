import { Routes } from '@angular/router';
import { SITE } from './content/site';
import { HomeComponent } from './pages/home/home.component';
import type { PageSeo } from './seo';

const seo = (path: string, description: string): { seo: PageSeo } => ({
  seo: { path, description }
});

export const routes: Routes = [
  // Home is the landing route, so it is bundled eagerly: lazy-loading it would
  // add a second round trip before anything can render.
  { path: '', component: HomeComponent, title: SITE.title, data: seo('', SITE.description) },
  {
    path: 'privacy',
    title: 'Privacy Policy — CareVoice',
    data: seo(
      'privacy/',
      'How CareVoice collects, uses and protects information, including waitlist emails and clinical data (PHI).'
    ),
    loadComponent: () => import('./pages/legal/privacy.component').then((m) => m.PrivacyComponent)
  },
  {
    path: 'terms',
    title: 'Terms of Service — CareVoice',
    data: seo(
      'terms/',
      'Terms of Service for CareVoice, the AI-assisted SOAP note platform for licensed mental health professionals.'
    ),
    loadComponent: () => import('./pages/legal/terms.component').then((m) => m.TermsComponent)
  },
  {
    path: 'hipaa',
    title: 'HIPAA Notice — CareVoice',
    data: seo(
      'hipaa/',
      'The technical safeguards CareVoice builds in to support HIPAA Security Rule compliance: encryption, access controls, audit logging and BAAs.'
    ),
    loadComponent: () => import('./pages/legal/hipaa.component').then((m) => m.HipaaComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
