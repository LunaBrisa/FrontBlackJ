import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';

import { AuthService } from './services/auth.service';
import { WebSocketService } from './services/websocket.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  private authService = inject(AuthService);
  private wsService = inject(WebSocketService);
  private router = inject(Router);

  title = 'BlackJack Casino';

  ngOnInit(): void {
    this.initializeApp();
    this.setupRouterEvents();
  }

  private initializeApp(): void {
    // Verificar si el usuario está autenticado al cargar la app
    if (this.authService.isAuthenticated()) {
      // Inicializar WebSocket si está autenticado
      this.wsService.connect();
    }
  }

  private setupRouterEvents(): void {
    // Escuchar cambios de ruta para actualizar el título
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: NavigationEnd) => {
        this.updatePageTitle(event.url);
      });
  }

  private updatePageTitle(url: string): void {
    let title = 'BlackJack Casino';
    
    if (url.includes('/game/')) {
      title += ' - Partida';
    } else if (url.includes('/dashboard')) {
      title += ' - Dashboard';
    } else if (url.includes('/login')) {
      title += ' - Iniciar Sesión';
    } else if (url.includes('/register')) {
      title += ' - Registrarse';
    }
    
    document.title = title;
  }
}