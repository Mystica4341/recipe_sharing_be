import { UserRole } from '../../modules/recipes/domain/enums/user/UserRole.js';
import { UserStatus } from '../../modules/recipes/domain/enums/user/UserStatus.js';

export interface AuthenticatedUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
}

export interface AuthenticatedRequest {
  headers: Record<string, string | string[] | undefined>;
  user?: AuthenticatedUser;
}
