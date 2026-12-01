export interface User {
  id: number;
  name: string;
  email: string;
  mobile?: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  mobile: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

/** What json-server-auth returns from POST /register and POST /login */
export interface AuthResponse {
  accessToken: string;
  user: User;
}
