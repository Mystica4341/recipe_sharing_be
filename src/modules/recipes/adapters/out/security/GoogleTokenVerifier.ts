import { Injectable } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import {
  GoogleUserProfile,
  IGoogleTokenVerifier,
} from '../../../ports/out/auth/IGoogleTokenVerifier.js';
import { InvalidCredentialsException } from '../../../domain/exceptions/auth/InvalidCredentialsException.js';

@Injectable()
export class GoogleTokenVerifier implements IGoogleTokenVerifier {
  async verifyIdToken(idToken: string): Promise<GoogleUserProfile> {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    if (!clientId) {
      throw new InvalidCredentialsException(
        'Google OAuth is not configured on the server. Please set GOOGLE_CLIENT_ID in recipe_sharing_be/.env',
      );
    }

    if (!idToken || !idToken.trim()) {
      throw new InvalidCredentialsException('Google ID token is required');
    }

    try {
      const client = new OAuth2Client(clientId);
      const ticket = await client.verifyIdToken({
        idToken: idToken.trim(),
        audience: clientId,
      });
      const payload = ticket.getPayload();

      if (!payload || !payload.email || !payload.sub) {
        throw new InvalidCredentialsException('Google token payload is incomplete');
      }

      if (payload.email_verified === false) {
        throw new InvalidCredentialsException('Google account email is not verified');
      }

      return {
        googleId: payload.sub,
        email: payload.email.toLowerCase().trim(),
        displayName: payload.name?.trim() || payload.email.split('@')[0],
        avatarUrl: payload.picture ?? null,
      };
    } catch (error) {
      if (error instanceof InvalidCredentialsException) {
        throw error;
      }
      throw new InvalidCredentialsException('Invalid or expired Google ID token');
    }
  }
}
