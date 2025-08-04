import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { GameService } from '../services/game.service';
import { WebSocketService } from '../services/websocket.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private gameService = inject(GameService);
  private wsService = inject(WebSocketService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  currentUser = this.authService.currentUser;
  isCreatingGame = signal<boolean>(false);
  isJoiningGame = signal<boolean>(false);
  errorMessage = signal<string>('');
  successMessage = signal<string>('');

  joinGameForm = this.fb.group({
    gameCode: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]]
  });

  ngOnInit(): void {
    this.wsService.connect();
    this.clearMessages();
  }

  ngOnDestroy(): void {
    this.wsService.disconnect();
  }

  createGame(): void {
    this.isCreatingGame.set(true);
    this.clearMessages();

    this.gameService.createGame().subscribe({
      next: (response) => {
        this.isCreatingGame.set(false);
        if (response.success && response.data) {
          this.successMessage.set('¡Partida creada exitosamente!');
          // Redirigir a la sala de juego después de un breve delay
          setTimeout(() => {
            this.router.navigate(['/game', response.data!.game.code]);
          }, 1500);
        } else {
          // 🔧 CORREGIR: Usar response.data?.message o un mensaje por defecto
          this.errorMessage.set('Error al crear la partida');
        }
      },
      error: (err) => {
        this.isCreatingGame.set(false);
        this.errorMessage.set(err.error?.message || 'Error de conexión');
      }
    });
  }

  joinGame(): void {
    if (this.joinGameForm.invalid) {
      this.joinGameForm.markAllAsTouched();
      return;
    }

    this.isJoiningGame.set(true);
    this.clearMessages();

    const gameCode = this.joinGameForm.value.gameCode!.toUpperCase();

    this.gameService.joinGame(gameCode).subscribe({
      next: (response) => {
        this.isJoiningGame.set(false);
        if (response.success) {
          this.successMessage.set('¡Te uniste a la partida exitosamente!');
          // Redirigir a la sala de juego después de un breve delay
          setTimeout(() => {
            this.router.navigate(['/game', gameCode]);
          }, 1500);
        } else {
          this.errorMessage.set(response.message || 'Error al unirse a la partida');
        }
      },
      error: (err) => {
        this.isJoiningGame.set(false);
        this.errorMessage.set(err.error?.message || 'Error de conexión');
      }
    });
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.router.navigate(['/']);
      },
      error: (err) => {
        console.error('Error al cerrar sesión:', err);
        // Forzar logout local si hay error en el servidor
        localStorage.clear();
        this.router.navigate(['/']);
      }
    });
  }

  private clearMessages(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  getGameCodeError(): string {
    const gameCodeControl = this.joinGameForm.get('gameCode');
    if (gameCodeControl?.touched && gameCodeControl?.errors) {
      if (gameCodeControl.errors['required']) return 'Código de partida requerido';
      if (gameCodeControl.errors['minlength'] || gameCodeControl.errors['maxlength']) {
        return 'El código debe tener exactamente 6 caracteres';
      }
    }
    return '';
  }

  onGameCodeInput(event: any): void {
    const value = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    this.joinGameForm.patchValue({ gameCode: value });
  }
}