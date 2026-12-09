import { User } from '../../../domain/entities/user/User.js';
import { UserRole } from '../../../domain/enums/user/UserRole.js';

export interface UpdateUserProfileCommand {
  displayName?: string;
  bio?: string | null;
  avatarUrl?: string | null;
  phoneNumber?: string | null;
}

export const UPDATE_USER_USE_CASE = Symbol('UPDATE_USER_USE_CASE');

export interface IUpdateUserUseCase {
  updateProfile(id: string, command: UpdateUserProfileCommand): Promise<User>;
  updateAvatar(id: string, avatarUrl: string | null): Promise<User>;
  changeRole(id: string, role: UserRole): Promise<User>;
  updatePassword(id: string, newPasswordHash: string): Promise<User>;
}
