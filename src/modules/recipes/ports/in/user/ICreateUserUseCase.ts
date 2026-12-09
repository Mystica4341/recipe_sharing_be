import { User } from '../../../domain/entities/user/User.js';
import { UserRole } from '../../../domain/enums/user/UserRole.js';

export interface CreateUserCommand {
  email: string;
  username: string;
  passwordHash: string;
  displayName: string;
  avatarUrl?: string | null;
  bio?: string | null;
  phoneNumber?: string | null;
  role?: UserRole;
}

export const CREATE_USER_USE_CASE = Symbol('CREATE_USER_USE_CASE');

export interface ICreateUserUseCase {
  create(command: CreateUserCommand): Promise<User>;
}
