export interface User {
  id: number;
  fullName: string;
  email: string;
  createdAt?: string;
}

export interface Card {
  id?: number;
  suit: 'hearts' | 'diamonds' | 'clubs' | 'spades';
  rank: string;
  value: number;
}

// 🔧 ACTUALIZAR INTERFAZ PLAYER CON PERMISOS DE CARTAS
export interface Player {
  id: number;
  fullName: string;
  email: string;
  turnOrder?: number;
  totalPoints: number;
  currentCards: number;
  status: 'active' | 'finished' | 'abandoned' | 'waiting_card';
  hasFinishedTurn?: boolean;
  // 🔧 CARTAS ESPECÍFICAS
  cards: Card[];  // Cartas que el usuario puede ver
  hiddenCards?: number;  // Número de cartas ocultas
  canSeeCards?: boolean;  // Si el usuario puede ver las cartas de este jugador
  // Compatibilidad
  user?: User;
  cardRequestStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  cardRequestAt?: string;
  joinedAt?: string;
}

export interface Game {
  id: number;
  code: string;
  status: 'waiting' | 'in_progress' | 'finished';
  maxPlayers: number;
  host: User;
  players: Player[];
  currentTurnPlayerId?: number;
  createdAt: string;
  updatedAt?: string;
}

// 🔧 NUEVA INTERFAZ PARA RESPUESTA DE PARTIDA CON PERMISOS
export interface GameStateResponse {
  success: boolean;
  message?: string;
  data?: {
    game: Game;
    currentPlayer?: Player;
    userPermissions?: {
      isHost: boolean;
      isPlayer: boolean;
      canSeeAllCards: boolean;
      userId: number;
    };
  };
}

// 🔧 NUEVA INTERFAZ PARA EVENTOS DE CARTAS
export interface CardEvent {
  card?: Card;
  totalPoints: number;
  cardCount: number;
  allCards?: Card[];
  playerId: number;
  playerName?: string;
  message: string;
  hiddenCards?: number;
}

export interface GameResponse {
  success: boolean;
  message?: string;
  data?: {
    game: Game;
    player?: Player;
    winner?: Player;
    card?: Card;
  };
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  data?: {
    user: User;
    token: string;
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
}