import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Game, Player, User, Card } from '../../../interfaces/game.interface';

@Component({
  selector: 'app-game-board',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './game-board.component.html',
  styleUrl: './game-board.component.css'
})
export class GameBoardComponent implements OnChanges {
  @Input() game: Game | null = null;
  @Input() currentUser: User | null = null;
  @Input() isHost: boolean = false;
  @Input() gameStarted: boolean = false;
  @Input() canSeeAllCards: boolean = false;
  @Input() userPermissions: any = {};

  // 🔧 AÑADIR ESTE MÉTODO PARA DEBUG
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['gameStarted']) {
      console.log('🎮 GameBoard - gameStarted cambió:', {
        previous: changes['gameStarted'].previousValue,
        current: changes['gameStarted'].currentValue,
        game: this.game,
        players: this.game?.players?.length || 0
      });
    }
    
    if (changes['game']) {
      console.log('🎮 GameBoard - game cambió:', {
        game: this.game,
        status: this.game?.status,
        players: this.game?.players?.length || 0
      });
    }
  }

  // 🔧 MÉTODO PARA VERIFICAR SI PUEDE VER LAS CARTAS DE UN JUGADOR
  canSeePlayerCards(player: Player): boolean {
    return this.canSeeAllCards || player.id === this.currentUser?.id;
  }

  // 🔧 MÉTODO PARA OBTENER LAS CARTAS A MOSTRAR
  getPlayerCardsToShow(player: Player): Card[] {
    if (this.canSeePlayerCards(player)) {
      return player.cards || [];
    }
    return [];
  }

  // 🔧 MÉTODO PARA OBTENER EL NÚMERO DE CARTAS OCULTAS
  getHiddenCardsCount(player: Player): number {
    if (this.canSeePlayerCards(player)) {
      return 0;
    }
    return player.hiddenCards || player.currentCards || 0;
  }

  // 🔧 MÉTODO PARA VERIFICAR SI EL JUGADOR ESTÁ BUST
  isPlayerBust(player: Player): boolean {
    return player.totalPoints > 21;
  }

  // 🔧 MÉTODO PARA VERIFICAR SI EL JUGADOR TIENE BLACKJACK
  hasPlayerBlackjack(player: Player): boolean {
    return player.totalPoints === 21;
  }

  // 🔧 OBTENER NOMBRE DEL JUGADOR ACTUAL EN EL TURNO
  getCurrentPlayerName(): string {
    if (!this.game?.currentTurnPlayerId || !this.game?.players) {
      return 'Desconocido';
    }
    
    const currentPlayer = this.game.players.find(p => p.id === this.game!.currentTurnPlayerId);
    return currentPlayer?.fullName || 'Desconocido';
  }

  // 🔧 MÉTODO PARA OBTENER EL COLOR DEL PALO
  getSuitColor(suit: string): string {
    return suit === 'hearts' || suit === 'diamonds' ? '#e74c3c' : '#2c3e50';
  }

  // 🔧 MÉTODO PARA OBTENER EL SÍMBOLO DEL PALO
  getSuitSymbol(suit: string): string {
    const symbols: { [key: string]: string } = {
      hearts: '♥',
      diamonds: '♦',
      clubs: '♣',
      spades: '♠'
    };
    return symbols[suit] || '🃏';
  }

  // 🔧 HACER Array DISPONIBLE EN EL TEMPLATE
  Array = Array;
}