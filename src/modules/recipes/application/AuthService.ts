import { randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  AuthResult,
  ChangePasswordCommand,
  IAuthService,
  LoginCommand,
  RegisterCommand,
} from '../ports/in/auth/IAuthService.js';
import {
  USER_REPOSITORY_PORT,
  type IUserRepository,
} from '../ports/out/user/IUserRepository.js';
import {
  PASSWORD_HASHER_PORT,
  type IPasswordHasher,
} from '../ports/out/auth/IPasswordHasher.js';
import {
  TOKEN_PROVIDER_PORT,
  type ITokenProvider,
} from '../ports/out/auth/ITokenProvider.js';
import {
  GOOGLE_TOKEN_VERIFIER_PORT,
  type IGoogleTokenVerifier,
} from '../ports/out/auth/IGoogleTokenVerifier.js';
import { User } from '../domain/entities/user/User.js';
import { UserRole } from '../domain/enums/user/UserRole.js';
import { UserStatus } from '../domain/enums/user/UserStatus.js';
import { InvalidUserDataException } from '../domain/exceptions/user/InvalidUserDataException.js';
import { UserAlreadyExistsException } from '../domain/exceptions/user/UserAlreadyExistsException.js';
import { UserNotFoundException } from '../domain/exceptions/user/UserNotFoundException.js';
import { InvalidCredentialsException } from '../domain/exceptions/auth/InvalidCredentialsException.js';
import { AccountDisabledException } from '../domain/exceptions/auth/AccountDisabledException.js';

@Injectable()
export class AuthService implements IAuthService {
  constructor(
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: IUserRepository,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: IPasswordHasher,
    @Inject(TOKEN_PROVIDER_PORT)
    private readonly tokenProvider: ITokenProvider,
    @Inject(GOOGLE_TOKEN_VERIFIER_PORT)
    private readonly googleTokenVerifier: IGoogleTokenVerifier,
  ) {}

  async register(command: RegisterCommand): Promise<AuthResult> {
    if (!command.password || command.password.length < 6) {
      throw new InvalidUserDataException('Password must be at least 6 characters long');
    }

    const passwordHash = await this.passwordHasher.hash(command.password);

    const user = new User({
      email: command.email,
      username: command.username,
      displayName: command.displayName,
      passwordHash,
      role: UserRole.USER,
      status: UserStatus.ACTIVE,
    });

    const existingEmail = await this.userRepository.findByEmail(user.email, true);
    if (existingEmail) {
      throw new UserAlreadyExistsException('email', user.email);
    }

    const existingUsername = await this.userRepository.findByUsername(user.username, true);
    if (existingUsername) {
      throw new UserAlreadyExistsException('username', user.username);
    }

    const saved = await this.userRepository.save(user);
    const accessToken = this.issueToken(saved);
    return { accessToken, user: saved };
  }

  async login(command: LoginCommand): Promise<AuthResult> {
    const identifier = command.identifier?.trim();
    if (!identifier || !command.password) {
      throw new InvalidCredentialsException();
    }

    const user = identifier.includes('@')
      ? await this.userRepository.findByEmail(identifier.toLowerCase(), true)
      : await this.userRepository.findByUsername(identifier, true);

    if (!user) {
      throw new InvalidCredentialsException();
    }

    if (user.status !== UserStatus.ACTIVE || user.isDeleted()) {
      throw new AccountDisabledException(
        user.status === UserStatus.BANNED
          ? 'This account has been banned by an administrator'
          : 'This account is inactive or deleted',
      );
    }

    const valid = await this.passwordHasher.compare(command.password, user.passwordHash);
    if (!valid) {
      throw new InvalidCredentialsException();
    }

    const accessToken = this.issueToken(user);
    return { accessToken, user };
  }

  async loginWithGoogle(idToken: string): Promise<AuthResult> {
    const profile = await this.googleTokenVerifier.verifyIdToken(idToken);
    const existing = await this.userRepository.findByEmail(profile.email, true);

    if (existing) {
      if (existing.status !== UserStatus.ACTIVE || existing.isDeleted()) {
        throw new AccountDisabledException(
          existing.status === UserStatus.BANNED
            ? 'This account has been banned by an administrator'
            : 'This account is inactive or deleted',
        );
      }

      // Sync Google avatar if user has none set yet
      if (!existing.avatarUrl && profile.avatarUrl) {
        existing.updateAvatar(profile.avatarUrl);
        const updated = await this.userRepository.save(existing);
        return { accessToken: this.issueToken(updated), user: updated };
      }

      return { accessToken: this.issueToken(existing), user: existing };
    }

    const username = await this.generateUniqueUsername(profile.email);
    const randomPasswordHash = await this.passwordHasher.hash(randomBytes(24).toString('hex'));

    const created = new User({
      email: profile.email,
      username,
      displayName: profile.displayName,
      passwordHash: randomPasswordHash,
      avatarUrl: profile.avatarUrl,
      role: UserRole.USER,
      status: UserStatus.ACTIVE,
    });

    const saved = await this.userRepository.save(created);
    return { accessToken: this.issueToken(saved), user: saved };
  }

  async changePassword(userId: string, command: ChangePasswordCommand): Promise<void> {
    if (!command.currentPassword || !command.newPassword) {
      throw new InvalidUserDataException('Current password and new password are required');
    }
    if (command.newPassword.length < 6) {
      throw new InvalidUserDataException('New password must be at least 6 characters long');
    }

    const user = await this.userRepository.findById(userId, false);
    if (!user) {
      throw new UserNotFoundException(userId);
    }
    if (user.status !== UserStatus.ACTIVE) {
      throw new AccountDisabledException();
    }

    const matches = await this.passwordHasher.compare(command.currentPassword, user.passwordHash);
    if (!matches) {
      throw new InvalidCredentialsException('Current password is incorrect');
    }

    const newHash = await this.passwordHasher.hash(command.newPassword);
    user.updatePassword(newHash);
    await this.userRepository.save(user);
  }

  async getCurrentUser(userId: string): Promise<User> {
    const user = await this.userRepository.findById(userId, false);
    if (!user) {
      throw new UserNotFoundException(userId);
    }
    if (user.status !== UserStatus.ACTIVE) {
      throw new AccountDisabledException();
    }
    return user;
  }

  private async generateUniqueUsername(email: string): Promise<string> {
    const prefix = email
      .split('@')[0]
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '')
      .slice(0, 18);
    const base = prefix.length >= 3 ? prefix : `chef_${prefix || 'user'}`;

    const firstTry = await this.userRepository.findByUsername(base, true);
    if (!firstTry) {
      return base;
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      const suffix = randomBytes(2).toString('hex');
      const candidate = `${base.slice(0, 15)}_${suffix}`;
      const existing = await this.userRepository.findByUsername(candidate, true);
      if (!existing) {
        return candidate;
      }
    }

    return `user_${randomBytes(4).toString('hex')}`;
  }

  private issueToken(user: User): string {
    return this.tokenProvider.sign({
      sub: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
    });
  }
}
