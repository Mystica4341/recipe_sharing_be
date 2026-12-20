import { beforeEach, describe, expect, it } from 'vitest';
import { AuthService } from './AuthService.js';
import { IPasswordHasher } from '../ports/out/auth/IPasswordHasher.js';
import { ITokenProvider, JwtPayload } from '../ports/out/auth/ITokenProvider.js';
import {
  GoogleUserProfile,
  IGoogleTokenVerifier,
} from '../ports/out/auth/IGoogleTokenVerifier.js';
import { FakeUserRepository } from '../../../../test/fakes/FakeRepositories.js';
import { UserRole } from '../domain/enums/user/UserRole.js';
import { UserStatus } from '../domain/enums/user/UserStatus.js';
import { InvalidUserDataException } from '../domain/exceptions/user/InvalidUserDataException.js';
import { UserAlreadyExistsException } from '../domain/exceptions/user/UserAlreadyExistsException.js';
import { InvalidCredentialsException } from '../domain/exceptions/auth/InvalidCredentialsException.js';
import { AccountDisabledException } from '../domain/exceptions/auth/AccountDisabledException.js';

class FakePasswordHasher implements IPasswordHasher {
  async hash(plainText: string): Promise<string> {
    return await Promise.resolve(`hashed:${plainText}`);
  }

  async compare(plainText: string, hash: string): Promise<boolean> {
    return await Promise.resolve(hash === `hashed:${plainText}`);
  }
}

class FakeTokenProvider implements ITokenProvider {
  sign(payload: JwtPayload): string {
    return `token:${payload.sub}:${payload.role}`;
  }

  verify(token: string): JwtPayload {
    const [, sub, role] = token.split(':');
    return { sub, email: '', username: '', role: role as UserRole };
  }
}

class FakeGoogleTokenVerifier implements IGoogleTokenVerifier {
  async verifyIdToken(idToken: string): Promise<GoogleUserProfile> {
    if (idToken === 'invalid-token') {
      throw new InvalidCredentialsException('Invalid Google ID token');
    }
    if (idToken === 'google-existing') {
      return await Promise.resolve({
        googleId: 'g-100',
        email: 'chef@example.com',
        displayName: 'Chef Google',
        avatarUrl: 'https://lh3.googleusercontent.com/chef.jpg',
      });
    }
    return await Promise.resolve({
      googleId: 'g-200',
      email: 'new.google@gmail.com',
      displayName: 'Google Foodie',
      avatarUrl: 'https://lh3.googleusercontent.com/foodie.jpg',
    });
  }
}

describe('AuthService', () => {
  let userRepo: FakeUserRepository;
  let authService: AuthService;

  beforeEach(() => {
    userRepo = new FakeUserRepository();
    authService = new AuthService(
      userRepo,
      new FakePasswordHasher(),
      new FakeTokenProvider(),
      new FakeGoogleTokenVerifier(),
    );
  });

  it('registers a new USER, hashes password, and returns a JWT token', async () => {
    const result = await authService.register({
      email: 'newbie@example.com',
      username: 'newbie',
      displayName: 'Newbie Cook',
      password: 'Pa$$w0rd',
    });

    expect(result.user.role).toBe(UserRole.USER);
    expect(result.user.status).toBe(UserStatus.ACTIVE);
    expect(result.user.passwordHash).toBe('hashed:Pa$$w0rd');
    expect(result.accessToken).toBe(`token:${result.user.id}:USER`);
  });

  it('rejects weak passwords (< 6 chars) and duplicate emails/usernames', async () => {
    await expect(
      authService.register({
        email: 'short@example.com',
        username: 'shortpwd',
        displayName: 'Short',
        password: '123',
      }),
    ).rejects.toThrow(InvalidUserDataException);

    await authService.register({
      email: 'dup@example.com',
      username: 'dupuser',
      displayName: 'Dup User',
      password: 'Pa$$w0rd',
    });

    await expect(
      authService.register({
        email: 'dup@example.com',
        username: 'otheruser',
        displayName: 'Other',
        password: 'Pa$$w0rd',
      }),
    ).rejects.toThrow(UserAlreadyExistsException);
  });

  it('logs in by email or username and rejects wrong passwords', async () => {
    const reg = await authService.register({
      email: 'chef@example.com',
      username: 'cheflogin',
      displayName: 'Chef Login',
      password: 'Pa$$w0rd',
    });

    const byEmail = await authService.login({
      identifier: 'CHEF@EXAMPLE.COM',
      password: 'Pa$$w0rd',
    });
    expect(byEmail.user.id).toBe(reg.user.id);

    const byUsername = await authService.login({
      identifier: 'cheflogin',
      password: 'Pa$$w0rd',
    });
    expect(byUsername.user.id).toBe(reg.user.id);

    await expect(
      authService.login({
        identifier: 'cheflogin',
        password: 'WrongPassword',
      }),
    ).rejects.toThrow(InvalidCredentialsException);
  });

  it('rejects login and getCurrentUser for banned accounts', async () => {
    const { user } = await authService.register({
      email: 'spam@example.com',
      username: 'spammer',
      displayName: 'Spammer',
      password: 'Pa$$w0rd',
    });

    user.ban();
    await userRepo.save(user);

    await expect(
      authService.login({ identifier: 'spammer', password: 'Pa$$w0rd' }),
    ).rejects.toThrow(AccountDisabledException);

    await expect(authService.getCurrentUser(user.id)).rejects.toThrow(AccountDisabledException);
  });

  it('creates a new USER on first Google OAuth login and links existing accounts by email', async () => {
    // 1. New Google user
    const firstGoogle = await authService.loginWithGoogle('google-new');
    expect(firstGoogle.user.email).toBe('new.google@gmail.com');
    expect(firstGoogle.user.username).toBe('newgoogle');
    expect(firstGoogle.user.avatarUrl).toBe('https://lh3.googleusercontent.com/foodie.jpg');
    expect(firstGoogle.user.role).toBe(UserRole.USER);
    expect(firstGoogle.accessToken).toContain(firstGoogle.user.id);

    // 2. Link existing email account and sync avatar when missing
    const existing = await authService.register({
      email: 'chef@example.com',
      username: 'chefexisting',
      displayName: 'Chef Existing',
      password: 'Pa$$w0rd',
    });

    const linked = await authService.loginWithGoogle('google-existing');
    expect(linked.user.id).toBe(existing.user.id);
    expect(linked.user.avatarUrl).toBe('https://lh3.googleusercontent.com/chef.jpg');

    // 3. Reject invalid token & banned Google user
    await expect(authService.loginWithGoogle('invalid-token')).rejects.toThrow(
      InvalidCredentialsException,
    );

    linked.user.ban();
    await userRepo.save(linked.user);
    await expect(authService.loginWithGoogle('google-existing')).rejects.toThrow(
      AccountDisabledException,
    );
  });

  it('changes password after verifying currentPassword and rejects wrong currentPassword', async () => {
    const { user } = await authService.register({
      email: 'pwd@example.com',
      username: 'pwduser',
      displayName: 'Pwd User',
      password: 'OldPassword1',
    });

    await expect(
      authService.changePassword(user.id, {
        currentPassword: 'WrongPassword',
        newPassword: 'NewPassword2',
      }),
    ).rejects.toThrow(InvalidCredentialsException);

    await expect(
      authService.changePassword(user.id, {
        currentPassword: 'OldPassword1',
        newPassword: '123',
      }),
    ).rejects.toThrow(InvalidUserDataException);

    await authService.changePassword(user.id, {
      currentPassword: 'OldPassword1',
      newPassword: 'NewPassword2',
    });

    const loggedIn = await authService.login({
      identifier: 'pwduser',
      password: 'NewPassword2',
    });
    expect(loggedIn.user.id).toBe(user.id);
  });
});
