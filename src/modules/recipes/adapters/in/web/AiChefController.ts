import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  NotFoundException,
  Post,
  Req,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { type Request } from 'express';
import { CurrentUser } from '../../../../../shared/auth/CurrentUserDecorator.js';
import { type AuthenticatedUser } from '../../../../../shared/auth/AuthenticatedUser.js';
import { OptionalJwtAuthGuard } from '../../../../../shared/auth/OptionalJwtAuthGuard.js';
import { AiChefProviderException } from '../../../domain/exceptions/ai/AiChefProviderException.js';
import { AiChefRateLimitException } from '../../../domain/exceptions/ai/AiChefRateLimitException.js';
import { InvalidAiChatRequestException } from '../../../domain/exceptions/ai/InvalidAiChatRequestException.js';
import { RecipeNotFoundException } from '../../../domain/exceptions/recipe/RecipeNotFoundException.js';
import {
  AI_CHEF_SERVICE_PORT,
  type IAiChefService,
} from '../../../ports/in/ai/IAiChefService.js';
import { AiChatRequestDto } from './dto/ai/AiChatRequestDto.js';
import { AiChatResponseDto } from './dto/ai/AiChatResponseDto.js';

@ApiTags('ai')
@ApiBearerAuth('access-token')
@Controller('ai')
export class AiChefController {
  constructor(
    @Inject(AI_CHEF_SERVICE_PORT)
    private readonly aiChefService: IAiChefService,
  ) {}

  @Post('chat')
  @UseGuards(OptionalJwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Hỏi đáp Đầu bếp AI theo ngữ cảnh công thức đang xem (Guest: 5/10p, User: 20/10p)',
  })
  @ApiResponse({ status: HttpStatus.OK, type: AiChatResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Câu hỏi không hợp lệ hoặc vượt quá 600 ký tự.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Vượt quá giới hạn số câu hỏi trong 10 phút.' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Google Gemini tạm thời không khả dụng.' })
  async chat(
    @Body() dto: AiChatRequestDto,
    @CurrentUser() currentUser: AuthenticatedUser | undefined,
    @Req() request: Request,
  ): Promise<AiChatResponseDto> {
    try {
      return await this.aiChefService.askAboutRecipe({
        recipeId: dto.recipeId,
        question: dto.question,
        lang: dto.lang,
        history: dto.history,
        userId: currentUser?.id ?? null,
        userRole: currentUser?.role ?? null,
        clientIp: this.extractClientIp(request),
      });
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  private extractClientIp(request: Request): string {
    const forwarded = request.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
      return forwarded.split(',')[0]?.trim() || 'unknown';
    }
    if (Array.isArray(forwarded) && forwarded[0]) {
      return forwarded[0].trim();
    }
    return request.ip || request.socket?.remoteAddress || 'unknown';
  }

  private handleDomainError(error: unknown): never {
    if (error instanceof InvalidAiChatRequestException) {
      throw new BadRequestException(error.message);
    }
    if (error instanceof RecipeNotFoundException) {
      throw new NotFoundException(error.message);
    }
    if (error instanceof AiChefRateLimitException) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          error: 'Too Many Requests',
          message: error.message,
          retryAfterSeconds: error.retryAfterSeconds,
          quotaLimit: error.quotaLimit,
          remainingQuota: 0,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (error instanceof AiChefProviderException) {
      throw new ServiceUnavailableException(error.message);
    }
    throw error;
  }
}
