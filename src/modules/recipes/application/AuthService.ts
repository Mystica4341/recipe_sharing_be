import { Inject, Injectable } from '@nestjs/common';
import {
  AuthResult,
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

  private issueToken(user: User): string {
    return this.tokenProvider.sign({
      sub: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
    });
  }
}
