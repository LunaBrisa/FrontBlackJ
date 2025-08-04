export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T | null;
}

export interface WebSocketEvent<T = any> {
  event: string;
  data: T;
}