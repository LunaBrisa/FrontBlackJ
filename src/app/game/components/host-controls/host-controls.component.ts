import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Game } from '../../../interfaces/game.interface';

@Component({
  selector: 'app-host-controls',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './host-controls.component.html',
  styleUrl: './host-controls.component.css'
})
export class HostControlsComponent implements OnChanges {
  @Input() game: Game | null = null;
  @Input() gameStarted: boolean = false;
  @Input() showCardRequest: boolean = false;
  @Input() pendingRequests: any[] = [];

  @Output() startGame = new EventEmitter<void>();
  @Output() approveCard = new EventEmitter<number>();
  @Output() rejectCard = new EventEmitter<number>();

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['pendingRequests'] && this.pendingRequests.length > 0) {
      console.log('🃏 Nuevas solicitudes de cartas:', this.pendingRequests);
      this.playNotificationSound();
    }
    
    // 🔧 MENSAJE ACTUALIZADO: El anfitrión solo administra, no juega
    if (changes['gameStarted'] && this.gameStarted) {
      console.log('🎮 HOST-CONTROLS: Juego iniciado, anfitrión ahora administra las cartas');
    }
  }

  onStartGame(): void {
    console.log('🚀 Iniciando juego desde host controls');
    this.startGame.emit();
  }

  onApproveCard(playerId: number): void {
    console.log('✅ Aprobando carta para jugador:', playerId);
    this.approveCard.emit(playerId);
  }

  onRejectCard(playerId: number): void {
    console.log('❌ Rechazando carta para jugador:', playerId);
    this.rejectCard.emit(playerId);
  }

  getCurrentPlayerName(): string {
    if (!this.game?.currentTurnPlayerId) return 'N/A';
    const currentPlayer = this.game.players.find(p => p.id === this.game!.currentTurnPlayerId);
    return currentPlayer?.fullName || 'N/A';
  }

  // 🔧 NUEVOS MÉTODOS PARA MANEJO DE SOLICITUDES
  getPlayerInitial(fullName?: string): string {
    return fullName?.charAt(0).toUpperCase() || '?';
  }

  getRequestAge(requestedAt?: Date): string {
    if (!requestedAt) return '';
    
    const now = new Date();
    const diff = Math.floor((now.getTime() - new Date(requestedAt).getTime()) / 1000);
    
    if (diff < 60) return `${diff}s`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    return `${Math.floor(diff / 3600)}h`;
  }

  isRequestOld(requestedAt?: Date): boolean {
    if (!requestedAt) return false;
    
    const now = new Date();
    const diff = (now.getTime() - new Date(requestedAt).getTime()) / 1000;
    return diff > 30; // Más de 30 segundos
  }

  canApproveCard(player?: any): boolean {
    if (!player) return false;
    
    const hasSpaceForCard = (player.currentCards || 0) < 6;
    const notOverLimit = (player.totalPoints || 0) < 21;
    
    return hasSpaceForCard && notOverLimit;
  }

  // 🔧 MÉTODO PARA REPRODUCIR SONIDO DE NOTIFICACIÓN
  private playNotificationSound(): void {
    try {
      // Crear un contexto de audio simple para notificación
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      
      gainNode.gain.value = 0.1;
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    } catch (error) {
      console.log('No se pudo reproducir sonido de notificación');
    }
  }

  get canStartGame(): boolean {
    const result = !this.gameStarted && 
           this.game?.players.length! >= 2 && 
           this.game?.status === 'waiting';
    
    return result;
  }

  get playersCount(): number {
    // Proteger contra nulos o indefinidos
    if (!this.game || !this.game.players) {
      return 0;
    }
    return this.game.players.length;
  }

  get maxPlayers(): number {
    return this.game?.maxPlayers || 4;
  }
}