import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './card.component.html',
  styleUrl: './card.component.css'
})
export class CardComponent {
  @Input() suit: 'hearts' | 'diamonds' | 'clubs' | 'spades' = 'hearts';
  @Input() rank: string = 'A';
  @Input() value: number = 1;
  @Input() isHidden: boolean = false;
  @Input() size: 'small' | 'medium' | 'large' = 'medium';

  get suitSymbol(): string {
    const symbols = {
      hearts: '♥️',
      diamonds: '♦️',
      clubs: '♣️',
      spades: '♠️'
    };
    return symbols[this.suit];
  }

  get suitColor(): string {
    return this.suit === 'hearts' || this.suit === 'diamonds' ? 'red' : 'black';
  }

  get cardClasses(): string {
    return `card ${this.suit} ${this.suitColor} ${this.size} ${this.isHidden ? 'hidden' : ''}`;
  }
}