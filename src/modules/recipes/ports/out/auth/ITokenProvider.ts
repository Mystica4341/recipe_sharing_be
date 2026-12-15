import { UserRole } from '../../../domain/enums/user/UserRole.js';

export interface JwtPayload {
  sub: string;
  email: string;
  username: string;
  role: UserRole;
}

export interface ITokenProvider {
  sign(payload: JwtPayload): string;
  verify(token: string): JwtPayload;
}

export const TOKEN_PROVIDER_PORT = Symbol('TOKEN_PROVIDER_PORT');
