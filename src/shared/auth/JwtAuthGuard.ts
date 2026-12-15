import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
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

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(TOKEN_PROVIDER_PORT)
    private readonly tokenProvider: ITokenProvider,
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: IUserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request);

    if (!token) {
      throw new UnauthorizedException('Authentication token is required');
    }

    let payload;
    try {
      payload = this.tokenProvider.verify(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired authentication token');
    }

    const user = await this.userRepository.findById(payload.sub, false);
    if (!user) {
      throw new UnauthorizedException('User account no longer exists');
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Your account has been banned or disabled');
    }

    request.user = {
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
      status: user.status,
    };

    return true;
  }

  private extractBearerToken(request: AuthenticatedRequest): string | null {
    const authHeader = request.headers.authorization;
    if (typeof authHeader !== 'string') {
      return null;
    }
    const [scheme, token] = authHeader.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      return null;
    }
    return token.trim();
  }
}
