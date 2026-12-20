import { User } from '../../../domain/entities/user/User.js';

export interface RegisterCommand {
  email: string;
  username: string;
  displayName: string;
  password: string;
}

export interface LoginCommand {
  identifier: string;
  password: string;
}

export interface AuthResult {
  accessToken: string;
  user: User;
}

export interface IAuthService {
  register(command: RegisterCommand): Promise<AuthResult>;
  login(command: LoginCommand): Promise<AuthResult>;
  loginWithGoogle(idToken: string): Promise<AuthResult>;
  getCurrentUser(userId: string): Promise<User>;
}

export const AUTH_SERVICE_PORT = Symbol('AUTH_SERVICE_PORT');
