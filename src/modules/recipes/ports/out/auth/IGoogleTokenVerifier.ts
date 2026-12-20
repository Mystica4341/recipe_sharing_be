export interface GoogleUserProfile {
  googleId: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface IGoogleTokenVerifier {
  verifyIdToken(idToken: string): Promise<GoogleUserProfile>;
}

export const GOOGLE_TOKEN_VERIFIER_PORT = Symbol('GOOGLE_TOKEN_VERIFIER_PORT');
