import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Card } from '../../../interfaces/game.interface';

@Component({
  selector: 'app-player-hand',
  standalone: true,
  imports: [CommonModule], // 🔧 Quitamos CardComponent por ahora
  templateUrl: './player-hand.component.html',
  styleUrl: './player-hand.component.css'
})
export class PlayerHandComponent {
  @Input() cards: Card[] = [];
  @Input() totalPoints: number = 0;
  @Input() isMyTurn: boolean = false;
  @Input() canRequestCard: boolean = false;
  @Input() maxCards: number = 6;
  
  // 🔧 INPUTS FALTANTES QUE CAUSAN LOS ERRORES
  @Input() canSeeCards: boolean = true;
  @Input() isCurrentUser: boolean = false;

  @Output() requestCard = new EventEmitter<void>();
  @Output() finishTurn = new EventEmitter<void>();

  onRequestCard(): void {
    if (this.canRequestCard) {
      this.requestCard.emit();
    }
  }

  onFinishTurn(): void {
    this.finishTurn.emit();
  }

  // 🔧 HELPER: Obtener símbolo del palo
  getSuitSymbol(suit: string): string {
    const symbols: { [key: string]: string } = {
      hearts: '♥',
      diamonds: '♦',
      clubs: '♣',
      spades: '♠'
    };
    return symbols[suit] || '🃏';
  }

  // 🔧 HELPER: Obtener color del palo
  getSuitColor(suit: string): string {
    return suit === 'hearts' || suit === 'diamonds' ? '#e74c3c' : '#2c3e50';
  }

  // 🔧 HELPER: Verificar si el jugador está bust
  get isBust(): boolean {
    return this.totalPoints > 21;
  }

  // 🔧 HELPER: Verificar si el jugador tiene blackjack
  get hasBlackjack(): boolean {
    return this.totalPoints === 21;
  }

  // 🔧 NUEVO: statusClass que falta en el template
  get statusClass(): string {
    if (this.isBust) return 'bust';
    if (this.hasBlackjack) return 'blackjack';
    if (this.isMyTurn) return 'my-turn';
    return 'normal';
  }

  // 🔧 NUEVO: isBlackjack (alias de hasBlackjack)
  get isBlackjack(): boolean {
    return this.hasBlackjack;
  }

  // 🔧 HELPER: Obtener clase CSS para el estado del jugador (renombrado)
  get handStatusClass(): string {
    return this.statusClass;
  }

  // 🔧 HELPER: Obtener mensaje de estado
  get statusMessage(): string {
    if (this.isBust) return '💥 ¡Te pasaste!';
    if (this.hasBlackjack) return '🎯 ¡BlackJack!';
    if (this.isMyTurn) return '⚡ Tu turno';
    return '⏳ Esperando';
  }

  // 🔧 NUEVO: cardsRemaining que falta en el template
  get cardsRemaining(): number {
    return Math.max(0, this.maxCards - this.cards.length);
  }

  // 🔧 HELPER: Verificar si puede solicitar más cartas
  get canRequestMoreCards(): boolean {
    return this.canRequestCard && 
           this.cards.length < this.maxCards && 
           this.totalPoints < 21 && 
           this.isMyTurn;
  }

  // 🔧 HELPER: Verificar si puede terminar turno
  get canFinishTurn(): boolean {
    return this.isMyTurn;
  }

  // 🔧 HACER Array DISPONIBLE EN EL TEMPLATE
  Array = Array;
}