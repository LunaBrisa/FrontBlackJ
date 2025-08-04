import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';

import { GameService } from '../../services/game.service';
import { AuthService } from '../../services/auth.service';
import { WebSocketService } from '../../services/websocket.service';
import { Game, User, Player } from '../../interfaces/game.interface';

import { GameBoardComponent } from '../components/game-board/game-board.component';
import { PlayerHandComponent } from '../components/player-hand/player-hand.component';
import { HostControlsComponent } from '../components/host-controls/host-controls.component';

interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
}

@Component({
  selector: 'app-game-room',
  standalone: true,
  imports: [
    CommonModule, 
    GameBoardComponent, 
    PlayerHandComponent, 
    HostControlsComponent
  ],
  templateUrl: './game-room.component.html',
  styleUrl: './game-room.component.css'
})
export class GameRoomComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private gameService = inject(GameService);
  private authService = inject(AuthService);
  private wsService = inject(WebSocketService);

  // 🔧 SIGNALS PARA EL TEMPLATE
  game = signal<Game | null>(null);
  currentUser = signal<User | null>(null);
  currentPlayer = signal<Player | null>(null);
  gameCode = signal<string>('');
  isLoading = signal<boolean>(true);
  error = signal<string | null>(null);
  
  // Estados del juego como signals
  gameStarted = signal<boolean>(false);
  isHost = signal<boolean>(false);
  isMyTurn = signal<boolean>(false);
  canRequestCard = signal<boolean>(false);
  showCardRequest = signal<boolean>(false);
  pendingRequests = signal<any[]>([]);
  
  // Mensajes
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  // Suscripciones
  private subscriptions: Subscription[] = [];

  // 🔧 NUEVAS PROPIEDADES
  canSeeAllCards = signal<boolean>(false);
  userPermissions = signal<any>({});

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    this.currentUser.set(user);
    
    if (!user) {
      this.router.navigate(['/login']);
      return;
    }

    // Conectar WebSocket si no está conectado
    if (!this.wsService.isConnected()) {
      this.wsService.connect();
    }

    // Obtener código del juego de la URL
    const code = this.route.snapshot.params['code'];
    this.gameCode.set(code);
    
    if (code) {
      this.loadGame();
      this.setupWebSocketListeners();
    } else {
      this.errorMessage.set('Código de juego no válido');
      this.isLoading.set(false);
    }
  }

  ngOnDestroy(): void {
    // Limpiar suscripciones
    this.subscriptions.forEach(sub => sub.unsubscribe());
    
    // Dejar la sala del juego
    const code = this.gameCode();
    if (code) {
      this.wsService.leaveGame(code);
    }
  }

  // 🔧 ÚNICO MÉTODO LOADGAME (SIN DUPLICADOS)
  private loadGame(showLoadingSpinner: boolean = true): void {
    const code = this.gameCode();
    if (!code) return;

    if (showLoadingSpinner) {
      this.isLoading.set(true);
    }
    
    const subscription = this.gameService.getGameInfo(code).subscribe({
      next: (response: any) => {
        if (response.success && response.data) {
          this.game.set(response.data.game || response.data);
          
          // 🔧 ESTABLECER PERMISOS SI ESTÁN DISPONIBLES
          if (response.data.userPermissions) {
            this.userPermissions.set(response.data.userPermissions);
            this.canSeeAllCards.set(response.data.userPermissions.canSeeAllCards || false);
          } else {
            // 🔧 ESTABLECER PERMISOS MANUALMENTE SI EL USUARIO ES HOST
            const game = response.data.game || response.data;
            const user = this.currentUser();
            if (user && game && game.host && game.host.id === user.id) {
              this.canSeeAllCards.set(true);
              this.userPermissions.set({
                canSeeAllCards: true,
                isHost: true
              });
            }
          }
          
          // 🔧 ESTABLECER JUGADOR ACTUAL SI ESTÁ DISPONIBLE
          if (response.data.currentPlayer) {
            this.currentPlayer.set(response.data.currentPlayer);
          }
          
          this.updateGameState();
          
          // Unirse al juego via WebSocket solo en carga inicial
          if (showLoadingSpinner) {
            this.wsService.joinGame(code);
          }
          
          this.errorMessage.set(null);
          
          console.log('🔄 Juego cargado:', {
            gameCode: code,
            hasPermissions: !!response.data.userPermissions,
            canSeeAllCards: this.canSeeAllCards(),
            isHost: this.userPermissions().isHost || this.isHost()
          });
        } else {
          this.errorMessage.set(response.message || 'No se pudo cargar el juego');
        }
      },
      error: (err: any) => {
        console.error('Error cargando juego:', err);
        this.errorMessage.set('Error al cargar el juego');
      },
      complete: () => {
        if (showLoadingSpinner) {
          this.isLoading.set(false);
        }
      }
    });

    this.subscriptions.push(subscription);
  }

  private setupWebSocketListeners(): void {
    // 🔧 Escuchar eventos de jugadores
    const playerEventsSub = this.wsService.playerEvents$.subscribe((event) => {
      console.log('🎮 Evento de jugador recibido:', event);
      
      switch (event.type) {
        case 'player_joined':
        case 'player-joined':
          this.handlePlayerJoined(event.data);
          break;
        case 'player-left':
          this.handlePlayerLeft(event.data);
          break;
        case 'turn_finished':
          this.handleTurnFinished(event.data);
          break;
      }
    });

    // 🔧 Escuchar eventos del juego CON PERMISOS
    const gameEventsSub = this.wsService.gameEvents$.subscribe((event) => {
      console.log('🎲 Evento de juego recibido:', event);
      
      switch (event.type) {
        case 'game_started':
          // 🔧 MANEJAR INICIO CON PERMISOS Y PRESERVAR HOST
          if (event.data?.game) {
            const currentGame = this.game();
            
            // Preservar host si no viene en la respuesta
            const updatedGame = {
              ...event.data.game,
              host: event.data.game.host || currentGame?.host,
              status: 'in_progress' as const // ✅ Forzar status correcto
            };
            
            console.log('🎮 Actualizando juego desde game_started:', {
              previousStatus: currentGame?.status,
              newStatus: updatedGame.status,
              hasPlayers: updatedGame.players?.length > 0
            });
            
            this.game.set(updatedGame);
            
            // Establecer permisos específicos según usuario
            if (event.data.userPermissions) {
              this.userPermissions.set(event.data.userPermissions);
              this.canSeeAllCards.set(event.data.userPermissions.canSeeAllCards || false);
            } else {
              // Si no hay permisos explícitos, establecer según si es host
              const user = this.currentUser();
              if (user && updatedGame.host && updatedGame.host.id === user.id) {
                this.canSeeAllCards.set(true);
                this.userPermissions.set({
                  canSeeAllCards: true,
                  isHost: true
                });
              }
            }
            
            this.updateGameState();
            
            // 🔧 VERIFICACIÓN ADICIONAL
            console.log('🎮 Estado final después de game_started:', {
              gameStatus: this.game()?.status,
              gameStarted: this.gameStarted(),
              isHost: this.isHost(),
              playersCount: this.game()?.players?.length
            });
          }
          break;
          
        case 'game-updated':
          console.log('🔄 Evento game-updated recibido:', event.data);
          if (event.data) {
            // 🔧 VERIFICAR QUE TENGA EL STATUS CORRECTO
            const updatedGame = {
              ...event.data,
              status: event.data.status || 'in_progress' as const
            };
            
            this.game.set(updatedGame);
            this.updateGameState();
            
            console.log('🔄 Estado después de game-updated:', {
              gameStatus: this.game()?.status,
              gameStarted: this.gameStarted()
            });
          } else {
            this.loadGame(false);
          }
          break;
          
        case 'turn_changed':
          this.updateGameState();
          break;
          
        case 'game_finished':
          this.handleGameFinished(event.data);
          break;

        case 'card_received':
          // 🃏 EL JUGADOR RECIBIÓ SU CARTA ESPECÍFICA
          if (event.data?.card && event.data?.allCards) {
            this.handleCardReceived(event.data);
          }
          break;

        case 'player_received_card_host':
          // 🎯 ANFITRIÓN VE LA CARTA ESPECÍFICA DE OTRO JUGADOR
          if (this.canSeeAllCards() && event.data?.playerId && event.data?.card) {
            this.handlePlayerCardForHost(event.data);
          }
          break;

        case 'player_received_card_others':
          // 👥 OTROS JUGADORES VEN ACTUALIZACIÓN SIN CARTA
          if (event.data?.playerId && !this.canSeeAllCards()) {
            this.handlePlayerCardForOthers(event.data);
          }
          break;

        case 'you_are_bust':
          // 💥 EL JUGADOR SE PASÓ DE 21
          if (event.data?.mustFinishTurn) {
            this.handlePlayerBust(event.data);
          }
          break;

        case 'player_bust':
          // 👥 OTRO JUGADOR SE PASÓ
          this.handleOtherPlayerBust(event.data);
          break;
      }
    });

    // 🔧 Escuchar eventos de cartas
    const cardEventsSub = this.wsService.cardEvents$.subscribe((event) => {
      console.log('🃏 Evento de carta recibido:', event);
      
      switch (event.type) {
        case 'card-request':
        case 'card_request_received':
          if (this.isHost()) {
            this.handleCardRequest(event.data);
          }
          break;
        case 'card-response':
        case 'card_request_approved':
          this.handleCardResponse(event.data);
          break;
      }
    });

    this.subscriptions.push(playerEventsSub, gameEventsSub, cardEventsSub);
  }

  // 🔧 MANEJADORES DE EVENTOS WEBSOCKET
  private handlePlayerJoined(data: any): void {
    console.log('👤 Manejando jugador que se unió:', data);
    this.loadGame(false);
  }

  private handlePlayerLeft(data: any): void {
    console.log('🚪 Manejando jugador que se fue:', data);
    this.loadGame(false);
  }

  private handleGameUpdated(gameData: any): void {
    console.log('🔄 Manejando actualización del juego:', gameData);
    if (gameData) {
      this.game.set(gameData);
      this.updateGameState();
    } else {
      this.loadGame(false);
    }
  }

  private handleTurnFinished(data: any): void {
    console.log('⏭️ Turno terminado:', data);
    this.loadGame(false);
  }

  private handleGameFinished(data: any): void {
    console.log('🏁 Juego terminado:', data);
    this.game.set(data);
    this.updateGameState();
  }

  private handleCardRequest(data: any): void {
    console.log('🃏 Solicitud de carta para host:', data);
    
    const current = this.pendingRequests();
    const existingRequest = current.find(req => req.playerId === data.player.id);
    
    if (!existingRequest) {
      const requestWithTimestamp = {
        ...data,
        playerId: data.player.id,
        requestedAt: new Date(),
        urgent: false
      };
      
      this.pendingRequests.set([...current, requestWithTimestamp]);
      this.showCardRequest.set(true);
      
      // Marcar como urgente después de 30 segundos
      setTimeout(() => {
        const updated = this.pendingRequests().map(req => 
          req.playerId === data.player.id ? { ...req, urgent: true } : req
        );
        this.pendingRequests.set(updated);
      }, 30000);
      
      // Auto-expirar después de 5 minutos
      setTimeout(() => {
        this.autoRejectRequest(data.player.id, 'Solicitud expirada por tiempo');
      }, 300000);
    }
  }

  private handleCardResponse(data: any): void {
    console.log('📋 Respuesta de carta:', data);
    const user = this.currentUser();
    
    if (data.playerId === user?.id) {
      if (data.approved && data.card) {
        this.addCardToHand(data.card);
        this.successMessage.set('¡Carta aprobada y recibida!');
      } else {
        this.errorMessage.set('Tu solicitud de carta fue rechazada');
      }
      this.clearMessage(3000);
    }
    
    // Remover la solicitud procesada de la lista del host
    if (this.isHost()) {
      const current = this.pendingRequests();
      this.pendingRequests.set(current.filter(req => req.playerId !== data.playerId));
      
      if (this.pendingRequests().length === 0) {
        this.showCardRequest.set(false);
      }
    }
    
    this.loadGame(false);
  }

  // 🔧 NUEVO: Manejar carta recibida por el jugador actual
  private handleCardReceived(data: any): void {
    const game = this.game();
    const user = this.currentUser();
    
    if (!game || !user) return;

    console.log('🎴 Procesando carta recibida:', data);

    // Actualizar las cartas del jugador actual
    const updatedPlayers = game.players.map(player => {
      if (player.id === user.id) {
        return {
          ...player,
          cards: data.allCards,           // ✅ Cartas específicas actualizadas
          totalPoints: data.totalPoints,
          currentCards: data.cardCount
        };
      }
      return player;
    });

    this.game.set({
      ...game,
      players: updatedPlayers
    });

    this.updateGameState();

    // Mostrar mensaje de éxito con carta específica
    this.successMessage.set(`¡Carta recibida! ${data.card.rank} de ${this.getSuitName(data.card.suit)}`);
    this.clearMessage(3000);
  }

  // 🔧 NUEVO: Manejar carta vista por el anfitrión
  private handlePlayerCardForHost(data: any): void {
    const game = this.game();
    
    if (!game || !this.canSeeAllCards()) return;

    console.log('👑 Anfitrión ve carta de jugador:', data);

    // Actualizar las cartas visibles para el anfitrión
    const updatedPlayers = game.players.map(player => {
      if (player.id === data.playerId) {
        return {
          ...player,
          cards: data.allCards,           // ✅ Todas las cartas visibles para anfitrión
          totalPoints: data.totalPoints,
          currentCards: data.cardCount,
          canSeeCards: true
        };
      }
      return player;
    });

    this.game.set({
      ...game,
      players: updatedPlayers
    });

    this.updateGameState();

    // Notificación para el anfitrión
    this.successMessage.set(`${data.playerName} recibió: ${data.card.rank} de ${this.getSuitName(data.card.suit)}`);
    this.clearMessage(3000);
  }

  // 🔧 NUEVO: Manejar carta vista por otros jugadores
  private handlePlayerCardForOthers(data: any): void {
    const game = this.game();
    
    if (!game) return;

    console.log('👥 Otros jugadores ven actualización:', data);

    // Actualizar solo el conteo de cartas para otros jugadores
    const updatedPlayers = game.players.map(player => {
      if (player.id === data.playerId) {
        return {
          ...player,
          currentCards: data.cardCount,
          hiddenCards: data.hiddenCards,  // ✅ Solo cantidad de cartas ocultas
          canSeeCards: false
        };
      }
      return player;
    });

    this.game.set({
      ...game,
      players: updatedPlayers
    });

    this.updateGameState();

    // Mostrar notificación general
    this.successMessage.set(data.message);
    this.clearMessage(2000);
  }

  // 🔧 NUEVO: Manejar cuando el jugador actual se pasa
  private handlePlayerBust(data: any): void {
    const player = this.currentPlayer();
    if (!player) return;

    console.log('💥 Jugador se pasó:', data);

    // 🔧 CORREGIR: Usar 'finished' en lugar de 'finished'
    const updatedPlayer: Player = {
      ...player,
      totalPoints: data.totalPoints,
      hasFinishedTurn: true,
      status: 'finished' as const  // ✅ Tipo correcto
    };

    this.currentPlayer.set(updatedPlayer);

    // Mostrar mensaje de bust
    this.errorMessage.set(data.message);
    this.clearMessage(5000);

    // Forzar terminar turno automáticamente
    setTimeout(() => {
      if (this.isMyTurn()) {
        this.onFinishTurn();
      }
    }, 2000);
  }

  // 🔧 NUEVO: Manejar cuando otro jugador se pasa
  private handleOtherPlayerBust(data: any): void {
    console.log('👥 Otro jugador se pasó:', data);
    
    this.successMessage.set(data.message);
    this.clearMessage(3000);
    
    // Recargar estado del juego
    this.loadGame(false);
  }

  // 🔧 HELPER: Unirse a la sala del juego
  private joinGameRoom(code: string): void {
    this.wsService.joinGame(code);
  }

  // 🔧 HELPER: Obtener nombre del palo
  private getSuitName(suit: string): string {
    const suitNames: { [key: string]: string } = {
      hearts: 'Corazones',
      diamonds: 'Diamantes',
      clubs: 'Tréboles',
      spades: 'Picas'
    };
    return suitNames[suit] || suit;
  }

  // 🔧 MÉTODOS PRINCIPALES
  async onStartGame(): Promise<void> {
    const game = this.game();
    const code = this.gameCode();
    if (!this.isHost() || !game || !code) return;

    try {
      const subscription = this.gameService.startGame(code).subscribe({
        next: (response: any) => {
          if (response.success) {
            console.log('🚀 Juego iniciado exitosamente - respuesta del servidor:', response.data);
            
            // 🔧 NO USAR LA RESPUESTA INCOMPLETA DEL SERVIDOR
            // En su lugar, cargar el juego completo desde el servidor
            this.successMessage.set('¡Partida iniciada! Cargando estado completo...');
            
            // 🔧 CARGAR EL ESTADO COMPLETO DEL JUEGO
            setTimeout(() => {
              this.loadGame(false);
            }, 500); // Pequeño delay para que el servidor procese
            
            this.clearMessage(2000);
          } else {
            this.errorMessage.set('Error al iniciar la partida');
          }
        },
        error: (error: any) => {
          console.error('Error iniciando juego:', error);
          this.errorMessage.set('Error al iniciar el juego');
          this.clearMessage(3000);
        }
      });
      
      this.subscriptions.push(subscription);
    } catch (error: any) {
      console.error('Error iniciando juego:', error);
      this.errorMessage.set('Error inesperado al iniciar el juego');
      this.clearMessage(3000);
    }
  }

  async onRequestCard(): Promise<void> {
    const game = this.game();
    const code = this.gameCode();
    const player = this.currentPlayer();
    
    if (!this.canRequestCard() || !player || !game || !code) return;

    if (player.cardRequestStatus === 'pending') {
      this.errorMessage.set('Ya tienes una solicitud pendiente. Espera la respuesta del anfitrión.');
      this.clearMessage(3000);
      return;
    }

    try {
      this.successMessage.set('Enviando solicitud al anfitrión...');
      
      const subscription = this.gameService.requestCard(code).subscribe({
        next: (response: any) => {
          if (response.success) {
            this.successMessage.set('Solicitud enviada. Espera la respuesta del anfitrión.');
            
            this.wsService.requestCard(code, `${player.user?.fullName || player.fullName || 'Jugador'} solicita una carta`);
            
            if (player) {
              player.cardRequestStatus = 'pending';
              this.currentPlayer.set({ ...player });
            }
          } else {
            this.errorMessage.set(response.message || 'Error al enviar solicitud');
          }
          this.clearMessage(3000);
        },
        error: (error: any) => {
          console.error('Error solicitando carta:', error);
          this.errorMessage.set('Error al solicitar carta. Inténtalo de nuevo.');
          this.clearMessage(3000);
        }
      });
      
      this.subscriptions.push(subscription);
    } catch (error: any) {
      console.error('Error solicitando carta:', error);
      this.errorMessage.set('Error inesperado al solicitar carta');
      this.clearMessage(3000);
    }
  }

  async onFinishTurn(): Promise<void> {
    const game = this.game();
    const code = this.gameCode();
    if (!this.isMyTurn() || !game || !code) return;

    try {
      const subscription = this.gameService.finishTurn(code).subscribe({
        next: (response: any) => {
          if (response.success && response.data?.game) {
            this.game.set(response.data.game);
            this.updateGameState();
            this.wsService.updateGameState(code, response.data.game);
          }
        },
        error: (error: any) => {
          console.error('Error terminando turno:', error);
        }
      });
      
      this.subscriptions.push(subscription);
    } catch (error: any) {
      console.error('Error terminando turno:', error);
    }
  }

  async onApproveCard(playerId: number): Promise<void> {
    const game = this.game();
    const code = this.gameCode();
    if (!this.isHost() || !game || !code) return;

    try {
      const subscription = this.gameService.approveCard(code, playerId).subscribe({
        next: (response: any) => {
          if (response.success) {
            this.successMessage.set('Carta aprobada y entregada');
            
            const current = this.pendingRequests();
            const updatedRequests = current.filter(req => req.playerId !== playerId);
            this.pendingRequests.set(updatedRequests);
            
            if (updatedRequests.length === 0) {
              this.showCardRequest.set(false);
            }
            
            this.wsService.respondToCardRequest(code, playerId, true, response.data?.card);
            
            if (response.data?.game) {
              this.game.set(response.data.game);
              this.updateGameState();
            }
          } else {
            this.errorMessage.set(response.message || 'Error al aprobar carta');
          }
          this.clearMessage(3000);
        },
        error: (error: any) => {
          console.error('Error aprobando carta:', error);
          this.errorMessage.set('Error al aprobar carta');
          this.clearMessage(3000);
        }
      });
      
      this.subscriptions.push(subscription);
    } catch (error: any) {
      console.error('Error aprobando carta:', error);
    }
  }

  async onRejectCard(playerId: number): Promise<void> {
    const code = this.gameCode();
    if (!this.isHost() || !code) return;

    try {
      const subscription = this.gameService.rejectCard(code, playerId).subscribe({
        next: (response: any) => {
          if (response.success) {
            this.successMessage.set('Solicitud rechazada');
            
            const current = this.pendingRequests();
            const updatedRequests = current.filter(req => req.playerId !== playerId);
            this.pendingRequests.set(updatedRequests);
            
            if (updatedRequests.length === 0) {
              this.showCardRequest.set(false);
            }
            
            this.wsService.respondToCardRequest(code, playerId, false);
          } else {
            this.errorMessage.set(response.message || 'Error al rechazar carta');
          }
          this.clearMessage(3000);
        },
        error: (error: any) => {
          console.error('Error rechazando carta:', error);
          this.errorMessage.set('Error al rechazar carta');
          this.clearMessage(3000);
        }
      });
      
      this.subscriptions.push(subscription);
    } catch (error: any) {
      console.error('Error rechazando carta:', error);
    }
  }

  onAbandonGame(): void {
    const game = this.game();
    if (!game) return;

    if (confirm('¿Estás seguro de que quieres abandonar la partida?')) {
      this.wsService.leaveGame(this.gameCode());
      this.router.navigate(['/dashboard']);
    }
  }

  // 🔧 MÉTODOS AUXILIARES
  private autoRejectRequest(playerId: number, reason: string): void {
    const current = this.pendingRequests();
    const request = current.find(req => req.playerId === playerId);
    
    if (request) {
      this.onRejectCard(playerId);
      this.errorMessage.set(`Solicitud de ${request.player?.fullName} expirada: ${reason}`);
      this.clearMessage(5000);
    }
  }

  // MEJORAR updateGameState para asegurar que gameStarted se establezca correctamente:

  private updateGameState(): void {
    const game = this.game();
    const user = this.currentUser();
    
    if (!game || !user) return;

    console.log('🔄 Actualizando estado del juego:', {
      gameStatus: game.status,
      hostId: game.host?.id || 'undefined',
      userId: user.id,
      playersCount: game.players?.length
    });

    // Establecer estados
    if (game.host && game.host.id) {
      this.isHost.set(game.host.id === user.id);
    }
    
    // 🔧 CRÍTICO: Asegurar que gameStarted se establezca correctamente
    const isGameStarted = game.status === 'in_progress';
    this.gameStarted.set(isGameStarted);
    
    console.log('🎮 Estado del juego actualizado:', {
      gameStatus: game.status,
      gameStarted: isGameStarted,
      isHost: this.isHost(),
      playersCount: game.players?.length
    });
    
    // Solo buscar jugador si NO es anfitrión
    let player = null;
    if (!this.isHost() && game.players) {
      player = game.players.find(p => p.id === user.id) || null;
    }
    
    this.currentPlayer.set(player);
    this.isMyTurn.set(game.currentTurnPlayerId === user.id);
    
    const hasCards = (player?.cards?.length || 0) < 6;
    const notOverLimit = (player?.totalPoints || 0) < 21;
    const noPendingRequest = (player as any)?.cardRequestStatus !== 'pending';
    const isPlayerTurn = this.isMyTurn();
    
    const canRequest = isPlayerTurn && hasCards && notOverLimit && noPendingRequest && !this.isHost();
    this.canRequestCard.set(canRequest);

    console.log('🔄 Estado actualizado completo:', {
      isHost: this.isHost(),
      gameStarted: this.gameStarted(),
      playersCount: game.players?.length || 0,
      isMyTurn: this.isMyTurn(),
      canRequestCard: this.canRequestCard(),
      currentTurnPlayerId: game.currentTurnPlayerId,
      myCards: player?.cards?.length || 0,
      myPoints: player?.totalPoints || 0
    });
  }

  private addCardToHand(card: any): void {
    const player = this.currentPlayer();
    if (player && player.cards) {
      player.cards.push(card);
      player.currentCards = player.cards.length;
      this.currentPlayer.set({ ...player });
    }
  }

  private clearMessage(delay: number = 3000): void {
    setTimeout(() => {
      this.errorMessage.set(null);
      this.successMessage.set(null);
    }, delay);
  }

  // 🔧 GETTERS PARA EL TEMPLATE
  get playerCards() {
    const player = this.currentPlayer();
    return player?.cards || [];
  }

  get totalPoints() {
    const player = this.currentPlayer();
    return player?.totalPoints || 0;
  }

  get myCards() {
    return this.playerCards;
  }

  get myPoints(): number {
    return this.totalPoints;
  }
}