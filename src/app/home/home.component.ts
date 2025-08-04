import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent {
  features = [
    {
      icon: '🎯',
      title: 'BlackJack Clásico',
      description: 'Juega el tradicional juego de cartas con reglas clásicas'
    },
    {
      icon: '👥',
      title: 'Multijugador',
      description: 'Hasta 4 jugadores en tiempo real'
    },
    {
      icon: '🎰',
      title: 'Casino Virtual',
      description: 'Experiencia de casino auténtica'
    },
    {
      icon: '⚡',
      title: 'Tiempo Real',
      description: 'Partidas en vivo con WebSocket'
    }
  ];
}