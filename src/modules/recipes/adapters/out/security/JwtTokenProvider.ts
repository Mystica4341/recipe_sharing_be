import { Injectable } from '@nestjs/common';
import jwt from 'jsonwebtoken';
import { ITokenProvider, JwtPayload } from '../../../ports/out/auth/ITokenProvider.js';
import { UserRole } from '../../../domain/enums/user/UserRole.js';

@Injectable()
export class JwtTokenProvider implements ITokenProvider {
  private readonly secret: string;
  private readonly expiresIn: string;

  constructor() {
    this.secret = process.env.JWT_SECRET ?? 'dev-recipe-sharing-super-secret-change-in-prod';
    this.expiresIn = process.env.JWT_EXPIRES_IN ?? '7d';
  }

  sign(payload: JwtPayload): string {
    return jwt.sign(payload, this.secret, {
      expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'],
    });
  }

  verify(token: string): JwtPayload {
    const decoded = jwt.verify(token, this.secret);
    if (typeof decoded !== 'object' || decoded === null || typeof decoded.sub !== 'string') {
      throw new Error('Invalid token payload');
    }

    const record = decoded as Record<string, unknown>;
    return {
      sub: decoded.sub,
      email: typeof record.email === 'string' ? record.email : '',
      username: typeof record.username === 'string' ? record.username : '',
      role: record.role as UserRole,
    };
  }
}
