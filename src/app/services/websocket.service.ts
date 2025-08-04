import { Injectable, inject } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable, Subject, BehaviorSubject } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class WebSocketService {
  private socket: Socket | null = null;
  private authService = inject(AuthService);
  private readonly serverUrl = 'http://localhost:3334'; // 👈 PUERTO WEBSOCKET SEPARADO
  private connectionStatus = new BehaviorSubject<'disconnected' | 'connecting' | 'connected'>('disconnected');
  
  // Subjects para eventos específicos
  private gameEvents = new Subject<any>();
  private cardEvents = new Subject<any>();
  private playerEvents = new Subject<any>();
  private errorEvents = new Subject<any>();

  // Observables públicos
  public gameEvents$ = this.gameEvents.asObservable();
  public cardEvents$ = this.cardEvents.asObservable();
  public playerEvents$ = this.playerEvents.asObservable();
  public errors$ = this.errorEvents.asObservable();

  connect(): void {
    if (this.socket?.connected) {
      console.log('WebSocket ya está conectado');
      return;
    }

    this.connectionStatus.next('connecting');
    console.log('🔌 Intentando conectar WebSocket a puerto 3334...');

    this.socket = io(this.serverUrl, {
      transports: ['websocket', 'polling'],
      upgrade: true,
      timeout: 20000,
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    // Eventos de conexión
    this.socket.on('connect', () => {
      console.log('✅ Conectado al servidor WebSocket en puerto 3334');
      this.connectionStatus.next('connected');
      this.authenticateSocket();
    });

    this.socket.on('disconnect', (reason) => {
      console.log('❌ Desconectado del servidor WebSocket:', reason);
      this.connectionStatus.next('disconnected');
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ Error de conexión WebSocket:', error);
      this.connectionStatus.next('disconnected');
    });

    // Eventos de error
    this.socket.on('error', (data) => {
      console.error('WebSocket error:', data);
      this.errorEvents.next(data);
    });

    // 👈 EVENTOS ORIGINALES (con guión bajo)
    this.socket.on('player_joined', (data) => {
      console.log('👤 Jugador se unió:', data);
      this.playerEvents.next({ type: 'player_joined', data });
    });

    this.socket.on('game_started', (data) => {
      console.log('🎮 Juego iniciado:', data);
      this.gameEvents.next({ type: 'game_started', data });
    });

    this.socket.on('turn_changed', (data) => {
      console.log('🔄 Turno cambiado:', data);
      this.gameEvents.next({ type: 'turn_changed', data });
    });

    this.socket.on('game_finished', (data) => {
      console.log('🏁 Juego terminado:', data);
      this.gameEvents.next({ type: 'game_finished', data });
    });

    // 👈 NUEVOS EVENTOS (con guión) - COMPATIBILIDAD
    this.socket.on('player-joined', (data) => {
      console.log('👤 Nuevo jugador:', data);
      this.playerEvents.next({ type: 'player-joined', data });
    });

    this.socket.on('player-left', (data) => {
      console.log('🚪 Jugador se fue:', data);
      this.playerEvents.next({ type: 'player-left', data });
    });

    this.socket.on('game-updated', (data) => {
      console.log('🔄 Juego actualizado:', data);
      this.gameEvents.next({ type: 'game-updated', data });
    });

    this.socket.on('card-request', (data) => {
      console.log('🃏 Solicitud de carta:', data);
      this.cardEvents.next({ type: 'card-request', data });
    });

    this.socket.on('card-response', (data) => {
      console.log('📋 Respuesta de carta:', data);
      this.cardEvents.next({ type: 'card-response', data });
    });

    // Eventos de cartas (originales)
    this.socket.on('card_request_sent', (data) => this.cardEvents.next({ type: 'card_request_sent', data }));
    this.socket.on('card_request_received', (data) => this.cardEvents.next({ type: 'card_request_received', data }));
    this.socket.on('card_request_approved', (data) => this.cardEvents.next({ type: 'card_request_approved', data }));
    this.socket.on('card_request_rejected', (data) => this.cardEvents.next({ type: 'card_request_rejected', data }));
    this.socket.on('card_received', (data) => this.cardEvents.next({ type: 'card_received', data }));
    this.socket.on('player_received_card', (data) => this.cardEvents.next({ type: 'player_received_card', data }));

    // Eventos de jugadores (originales)
    this.socket.on('turn_finished', (data) => this.playerEvents.next({ type: 'turn_finished', data }));
    this.socket.on('player_abandoned', (data) => this.playerEvents.next({ type: 'player_abandoned', data }));
    this.socket.on('player_bust', (data) => this.playerEvents.next({ type: 'player_bust', data }));
  }

  private authenticateSocket(): void {
    const user = this.authService.getCurrentUser();
    if (user && this.socket) {
      console.log(`🔐 Autenticando usuario ${user.id} en WebSocket`);
      this.socket.emit('authenticate', { userId: user.id });
    }
  }

  // Métodos públicos para emitir eventos
  joinGame(gameCode: string): void {
    if (!this.socket?.connected) {
      console.warn('WebSocket no está conectado');
      return;
    }

    const currentUser = this.authService.getCurrentUser();
    if (currentUser) {
      // Emitir ambos eventos para compatibilidad
      this.socket.emit('join_game', { gameCode });
      this.socket.emit('join-game', { gameCode, userId: currentUser.id });
      console.log(`🎮 Uniéndose al juego: ${gameCode}`);
    }
  }

  leaveGame(gameCode: string): void {
    if (!this.socket?.connected) return;

    const currentUser = this.authService.getCurrentUser();
    if (currentUser) {
      this.socket.emit('leave_game', { gameCode });
      this.socket.emit('leave-game', { gameCode, userId: currentUser.id });
      console.log(`🚪 Dejando el juego: ${gameCode}`);
    }
  }

  requestCard(gameCode: string, message: string): void {
    if (!this.socket?.connected) return;

    const currentUser = this.authService.getCurrentUser();
    if (currentUser) {
      this.socket.emit('request-card', {
        gameCode: gameCode,
        playerId: currentUser.id,
        message: message
      });
    }
  }

  respondToCardRequest(gameCode: string, playerId: number, approved: boolean, card?: any): void {
    if (!this.socket?.connected) return;

    this.socket.emit('card-response', {
      gameCode: gameCode,
      playerId: playerId,
      approved: approved,
      card: card
    });
  }

  updateGameState(gameCode: string, gameState: any): void {
    if (!this.socket?.connected) return;

    this.socket.emit('game-update', {
      gameCode: gameCode,
      gameState: gameState
    });
  }

  // Observables para escuchar eventos específicos
  onPlayerJoined(): Observable<any> {
    return new Observable(observer => {
      if (this.socket) {
        this.socket.on('player-joined', (data) => observer.next(data));
        this.socket.on('player_joined', (data) => observer.next(data));
      }
    });
  }

  onPlayerLeft(): Observable<any> {
    return new Observable(observer => {
      if (this.socket) {
        this.socket.on('player-left', (data) => observer.next(data));
      }
    });
  }

  onGameUpdated(): Observable<any> {
    return new Observable(observer => {
      if (this.socket) {
        this.socket.on('game-updated', (data) => observer.next(data));
      }
    });
  }

  onCardRequest(): Observable<any> {
    return new Observable(observer => {
      if (this.socket) {
        this.socket.on('card-request', (data) => observer.next(data));
      }
    });
  }

  onCardResponse(): Observable<any> {
    return new Observable(observer => {
      if (this.socket) {
        this.socket.on('card-response', (data) => observer.next(data));
      }
    });
  }

  // Métodos genéricos
  on(event: string, callback: (data: any) => void): void {
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  emit(event: string, data: any): void {
    if (this.socket) {
      this.socket.emit(event, data);
    }
  }

  // Getters
  getConnectionStatus(): Observable<'disconnected' | 'connecting' | 'connected'> {
    return this.connectionStatus.asObservable();
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connectionStatus.next('disconnected');
      console.log('🔌 WebSocket desconectado');
    }
  }
}