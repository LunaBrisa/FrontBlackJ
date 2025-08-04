import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './guards/auth.guard';

export const routes: Routes = [
  // Ruta por defecto
  {
    path: '',
    redirectTo: '/home',
    pathMatch: 'full'
  },

  // Rutas públicas (para usuarios no autenticados)
  {
    path: 'home',
    loadComponent: () => import('./home/home.component').then(m => m.HomeComponent),
    canActivate: [guestGuard],
    title: 'BlackJack Casino - Inicio'
  },
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login.component').then(m => m.LoginComponent),
    canActivate: [guestGuard],
    title: 'BlackJack Casino - Iniciar Sesión'
  },
  {
    path: 'register',
    loadComponent: () => import('./auth/register/register.component').then(m => m.RegisterComponent),
    canActivate: [guestGuard],
    title: 'BlackJack Casino - Registrarse'
  },

  // Rutas protegidas (requieren autenticación)
  {
    path: 'dashboard',
    loadComponent: () => import('./dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [authGuard],
    title: 'BlackJack Casino - Dashboard'
  },
  {
    path: 'game/:code',
    loadComponent: () => import('./game/game-room/game-room.component').then(m => m.GameRoomComponent),
    canActivate: [authGuard],
    title: 'BlackJack Casino - Partida'
  },

  // Ruta 404
  {
    path: '**',
    loadComponent: () => import('./shared/not-found/not-found.component').then(m => m.NotFoundComponent),
    title: 'Página no encontrada'
  }
];
