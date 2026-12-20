import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  NotFoundException,
  Patch,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  AUTH_SERVICE_PORT,
  type IAuthService,
} from '../../../ports/in/auth/IAuthService.js';
import { InvalidUserDataException } from '../../../domain/exceptions/user/InvalidUserDataException.js';
import { UserAlreadyExistsException } from '../../../domain/exceptions/user/UserAlreadyExistsException.js';
import { UserNotFoundException } from '../../../domain/exceptions/user/UserNotFoundException.js';
import { InvalidCredentialsException } from '../../../domain/exceptions/auth/InvalidCredentialsException.js';
import { AccountDisabledException } from '../../../domain/exceptions/auth/AccountDisabledException.js';
import { JwtAuthGuard } from '../../../../../shared/auth/JwtAuthGuard.js';
import { CurrentUser } from '../../../../../shared/auth/CurrentUserDecorator.js';
import { type AuthenticatedUser } from '../../../../../shared/auth/AuthenticatedUser.js';
import { RegisterDto } from './dto/auth/RegisterDto.js';
import { LoginDto } from './dto/auth/LoginDto.js';
import { GoogleLoginDto } from './dto/auth/GoogleLoginDto.js';
import { ChangePasswordDto } from './dto/auth/ChangePasswordDto.js';
import { AuthResponseDto } from './dto/auth/AuthResponseDto.js';
import { UserResponseDto } from './dto/user/UserResponseDto.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AUTH_SERVICE_PORT)
    private readonly authService: IAuthService,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Đăng ký tài khoản mới và nhận JWT Access Token' })
  @ApiResponse({ status: HttpStatus.CREATED, type: AuthResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu đăng ký không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Email hoặc username đã tồn tại.' })
  async register(@Body() dto: RegisterDto): Promise<AuthResponseDto> {
    try {
      const result = await this.authService.register(dto);
      return {
        accessToken: result.accessToken,
        user: UserResponseDto.fromDomain(result.user),
      };
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Đăng nhập bằng Email hoặc Username + Mật khẩu' })
  @ApiResponse({ status: HttpStatus.OK, type: AuthResponseDto })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Sai thông tin đăng nhập.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Tài khoản bị khóa hoặc đã xóa.' })
  async login(@Body() dto: LoginDto): Promise<AuthResponseDto> {
    try {
      const result = await this.authService.login(dto);
      return {
        accessToken: result.accessToken,
        user: UserResponseDto.fromDomain(result.user),
      };
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Post('google')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Đăng nhập / Đăng ký bằng Google ID Token (Google OAuth 2.0)' })
  @ApiResponse({ status: HttpStatus.OK, type: AuthResponseDto })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Google ID token không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Tài khoản bị khóa hoặc đã xóa.' })
  async loginWithGoogle(@Body() dto: GoogleLoginDto): Promise<AuthResponseDto> {
    try {
      const result = await this.authService.loginWithGoogle(dto.idToken);
      return {
        accessToken: result.accessToken,
        user: UserResponseDto.fromDomain(result.user),
      };
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch('password')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Đổi mật khẩu tài khoản hiện tại' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Đã cập nhật mật khẩu thành công.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Mật khẩu mới không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Mật khẩu hiện tại không đúng.' })
  async changePassword(
    @Body() dto: ChangePasswordDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<void> {
    try {
      await this.authService.changePassword(currentUser.id, dto);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Lấy thông tin tài khoản hiện tại từ JWT token' })
  @ApiResponse({ status: HttpStatus.OK, type: UserResponseDto })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Token không hợp lệ hoặc thiếu.' })
  async me(@CurrentUser() currentUser: AuthenticatedUser): Promise<UserResponseDto> {
    try {
      const user = await this.authService.getCurrentUser(currentUser.id);
      return UserResponseDto.fromDomain(user);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  private handleDomainError(error: unknown): never {
    if (error instanceof InvalidCredentialsException) {
      throw new UnauthorizedException(error.message);
    }
    if (error instanceof AccountDisabledException) {
      throw new ForbiddenException(error.message);
    }
    if (error instanceof UserAlreadyExistsException) {
      throw new ConflictException(error.message);
    }
    if (error instanceof InvalidUserDataException) {
      throw new BadRequestException(error.message);
    }
    if (error instanceof UserNotFoundException) {
      throw new NotFoundException(error.message);
    }
    throw error;
  }
}
