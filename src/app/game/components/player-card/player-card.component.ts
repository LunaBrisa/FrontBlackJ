import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Player } from '../../../interfaces/game.interface';
import { CardComponent } from '../../../components/card/card.component';

@Component({
  selector: 'app-player-card',
  standalone: true,
  imports: [CommonModule, CardComponent],
  templateUrl: './player-card.component.html',
  styleUrl: './player-card.component.css'
})
export class PlayerCardComponent {
  @Input() player!: Player;
  @Input() isCurrentTurn: boolean = false;
  @Input() isCurrentUser: boolean = false;
  @Input() position: string = 'center';
  @Input() gameStarted: boolean = false;

  get statusClass(): string {
    // 🔧 CORREGIR: Usar lógica de puntos en lugar de status 'bust'
    if (this.player.totalPoints > 21) return 'bust';          // ✅ Usar puntos
    if (this.player.totalPoints === 21) return 'blackjack';
    if (this.isCurrentTurn) return 'current-turn';
    if (this.player.status === 'finished') return 'finished';
    return 'normal';
  }

  get statusIcon(): string {
    // 🔧 CORREGIR: Usar lógica de puntos en lugar de status 'bust'
    if (this.player.totalPoints > 21) return '💥';           // ✅ Usar puntos
    if (this.player.totalPoints === 21) return '🎯';
    if (this.isCurrentTurn) return '⚡';
    if (this.player.status === 'finished') return '✅';
    return '👤';
  }

  get statusMessage(): string {
    // 🔧 CORREGIR: Usar lógica de puntos en lugar de status 'bust'
    if (this.player.totalPoints > 21) return 'Busted';       // ✅ Usar puntos
    if (this.player.totalPoints === 21) return 'BlackJack!';
    if (this.isCurrentTurn) return 'Su turno';
    if (this.player.status === 'finished') return 'Terminó';
    if (this.player.status === 'waiting_card') return 'Esperando carta';
    return 'Jugando';
  }

  get pointsClass(): string {
    if (this.player.totalPoints > 21) return 'bust';
    if (this.player.totalPoints === 21) return 'blackjack';
    if (this.player.totalPoints >= 17) return 'danger';
    return 'safe';
  }
}