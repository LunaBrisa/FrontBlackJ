import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
}

interface GameResponse {
  success: boolean;
  data: {
    game: any;
  };
}

@Injectable({
  providedIn: 'root'
})
export class GameService {
  private apiUrl = environment.apiUrl || 'http://localhost:3333/api';

  constructor(private http: HttpClient) {}

  createGame(): Observable<GameResponse> {
    return this.http.post<GameResponse>(`${this.apiUrl}/games`, {});
  }

  joinGame(gameCode: string): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/games/join`, {
      gameCode: gameCode  // 🔧 EN EL BODY
    });
  }

  startGame(gameCode: string): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/games/start`, {
      gameCode: gameCode  // 🔧 EN EL BODY
    });
  }

  getGameInfo(gameCode: string): Observable<GameResponse> {
    return this.http.get<GameResponse>(`${this.apiUrl}/games/${gameCode}`);
  }

  requestCard(gameCode: string): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/games/request-card`, {
      gameCode: gameCode  // 🔧 EN EL BODY
    });
  }

  finishTurn(gameCode: string): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/games/finish-turn`, {
      gameCode: gameCode  // 🔧 EN EL BODY
    });
  }

  approveCard(gameCode: string, playerId: number): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/games/approve-card`, {
      gameCode: gameCode,  // 🔧 EN EL BODY
      playerId: playerId   // 🔧 EN EL BODY
    });
  }

  rejectCard(gameCode: string, playerId: number): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/games/reject-card`, {
      gameCode: gameCode,  // 🔧 EN EL BODY
      playerId: playerId   // 🔧 EN EL BODY
    });
  }

  abandonGame(gameCode: string): Observable<ApiResponse> {
    return this.http.post<ApiResponse>(`${this.apiUrl}/games/abandon`, {
      gameCode: gameCode  // 🔧 EN EL BODY
    });
  }
}