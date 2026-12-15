import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import {
  TOKEN_PROVIDER_PORT,
  type ITokenProvider,
} from '../../modules/recipes/ports/out/auth/ITokenProvider.js';
import {
  USER_REPOSITORY_PORT,
  type IUserRepository,
} from '../../modules/recipes/ports/out/user/IUserRepository.js';
import { UserStatus } from '../../modules/recipes/domain/enums/user/UserStatus.js';
import { AuthenticatedRequest } from './AuthenticatedUser.js';

/**
 * Allows both Guests (unauthenticated) and logged-in users.
 * When a valid Bearer token is present, attaches `request.user` so handlers
 * can unlock role-aware query options (e.g. DRAFT/HIDDEN recipes for ADMIN/CHEF).
 */
@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
  constructor(
    @Inject(TOKEN_PROVIDER_PORT)
    private readonly tokenProvider: ITokenProvider,
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: IUserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = request.headers.authorization;
    if (typeof authHeader !== 'string') {
      return true;
    }

    const [scheme, token] = authHeader.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      return true;
    }

    try {
      const payload = this.tokenProvider.verify(token.trim());
      const user = await this.userRepository.findById(payload.sub, false);
      if (user && user.status === UserStatus.ACTIVE) {
        request.user = {
          id: user.id,
          email: user.email,
          username: user.username,
          displayName: user.displayName,
          role: user.role,
          status: user.status,
        };
      }
    } catch {
      // Ignore invalid/expired token on public endpoints so guests can still browse
    }

    return true;
  }
}
