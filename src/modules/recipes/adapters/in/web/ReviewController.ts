import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  REVIEW_SERVICE_PORT,
  type IReviewService,
} from '../../../ports/in/review/IReviewService.js';
import {
  USER_REPOSITORY_PORT,
  type IUserRepository,
} from '../../../ports/out/user/IUserRepository.js';
import { UserRole } from '../../../domain/enums/user/UserRole.js';
import { ReviewNotFoundException } from '../../../domain/exceptions/review/ReviewNotFoundException.js';
import { ReviewAlreadyExistsException } from '../../../domain/exceptions/review/ReviewAlreadyExistsException.js';
import { ReviewAccessDeniedException } from '../../../domain/exceptions/review/ReviewAccessDeniedException.js';
import { InvalidReviewDataException } from '../../../domain/exceptions/review/InvalidReviewDataException.js';
import { UserNotFoundException } from '../../../domain/exceptions/user/UserNotFoundException.js';
import { RecipeNotFoundException } from '../../../domain/exceptions/recipe/RecipeNotFoundException.js';
import { JwtAuthGuard } from '../../../../../shared/auth/JwtAuthGuard.js';
import { OptionalJwtAuthGuard } from '../../../../../shared/auth/OptionalJwtAuthGuard.js';
import { RolesGuard } from '../../../../../shared/auth/RolesGuard.js';
import { Roles } from '../../../../../shared/auth/RolesDecorator.js';
import { CurrentUser } from '../../../../../shared/auth/CurrentUserDecorator.js';
import { type AuthenticatedUser } from '../../../../../shared/auth/AuthenticatedUser.js';
import { CreateReviewDto } from './dto/review/CreateReviewDto.js';
import { UpdateReviewDto } from './dto/review/UpdateReviewDto.js';
import { ReviewResponseDto } from './dto/review/ReviewResponseDto.js';
import { ReviewRatingSummaryResponseDto } from './dto/review/ReviewRatingSummaryResponseDto.js';

@ApiTags('reviews')
@Controller('reviews')
export class ReviewController {
  constructor(
    @Inject(REVIEW_SERVICE_PORT)
    private readonly reviewService: IReviewService,
    @Inject(USER_REPOSITORY_PORT)
    private readonly userRepository: IUserRepository,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Gửi đánh giá (1-5 sao) và bình luận cho công thức (Yêu cầu đăng nhập)' })
  @ApiResponse({ status: HttpStatus.CREATED, type: ReviewResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Điểm sao hoặc bình luận không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy user hoặc công thức.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Người dùng đã đánh giá công thức này.' })
  async create(
    @Body() dto: CreateReviewDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<ReviewResponseDto> {
    try {
      const created = await this.reviewService.create({
        userId: currentUser.id,
        recipeId: dto.recipeId,
        rating: dto.rating,
        comment: dto.comment,
      });
      return ReviewResponseDto.fromDomain(created, currentUser.displayName);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Get('recipe/:recipeId')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Lấy danh sách đánh giá & bình luận của một công thức (Public)' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiQuery({ name: 'includeHidden', required: false, type: Boolean })
  @ApiResponse({ status: HttpStatus.OK, type: [ReviewResponseDto] })
  async findByRecipe(
    @Param('recipeId') recipeId: string,
    @CurrentUser() currentUser?: AuthenticatedUser,
    @Query('includeHidden') includeHidden?: string,
  ): Promise<ReviewResponseDto[]> {
    const allowHidden = currentUser?.role === UserRole.ADMIN && includeHidden === 'true';
    const reviews = await this.reviewService.getByRecipeId(recipeId, allowHidden);

    const uniqueUserIds = [...new Set(reviews.map((r) => r.userId))];
    const authorMap = new Map<string, string>();
    await Promise.all(
      uniqueUserIds.map(async (uid) => {
        const u = await this.userRepository.findById(uid, true);
        if (u) {
          authorMap.set(uid, u.displayName);
        }
      }),
    );

    return reviews.map((review) =>
      ReviewResponseDto.fromDomain(review, authorMap.get(review.userId)),
    );
  }

  @Get('recipe/:recipeId/summary')
  @ApiOperation({ summary: 'Lấy điểm sao trung bình và tổng số đánh giá của công thức (Public)' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: ReviewRatingSummaryResponseDto })
  async getRatingSummary(
    @Param('recipeId') recipeId: string,
  ): Promise<ReviewRatingSummaryResponseDto> {
    const summary = await this.reviewService.getRatingSummary(recipeId);
    return { recipeId, ...summary };
  }

  @Get('user/:userId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Lấy tất cả đánh giá của một người dùng (chính chủ hoặc Admin)' })
  @ApiParam({ name: 'userId', type: String })
  @ApiQuery({ name: 'includeDeleted', required: false, type: Boolean })
  @ApiResponse({ status: HttpStatus.OK, type: [ReviewResponseDto] })
  async findByUser(
    @Param('userId') userId: string,
    @CurrentUser() currentUser: AuthenticatedUser,
    @Query('includeDeleted') includeDeleted?: string,
  ): Promise<ReviewResponseDto[]> {
    if (currentUser.role !== UserRole.ADMIN && currentUser.id !== userId) {
      throw new ForbiddenException('You can only view your own review history');
    }
    const allowDeleted = currentUser.role === UserRole.ADMIN && includeDeleted === 'true';
    const reviews = await this.reviewService.getByUserId(userId, allowDeleted);
    return reviews.map((review) => ReviewResponseDto.fromDomain(review));
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Lấy chi tiết một đánh giá theo ID' })
  @ApiParam({ name: 'id', type: String })
  @ApiQuery({ name: 'includeDeleted', required: false, type: Boolean })
  @ApiResponse({ status: HttpStatus.OK, type: ReviewResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy đánh giá.' })
  async findOne(
    @Param('id') id: string,
    @CurrentUser() currentUser: AuthenticatedUser,
    @Query('includeDeleted') includeDeleted?: string,
  ): Promise<ReviewResponseDto> {
    try {
      const allowDeleted = currentUser.role === UserRole.ADMIN && includeDeleted === 'true';
      const review = await this.reviewService.getById(id, allowDeleted);
      return ReviewResponseDto.fromDomain(review);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Cập nhật điểm sao hoặc bình luận (chủ sở hữu)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: ReviewResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Không phải chủ sở hữu đánh giá.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy đánh giá.' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateReviewDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<ReviewResponseDto> {
    try {
      const updated = await this.reviewService.update(id, currentUser.id, {
        rating: dto.rating,
        comment: dto.comment,
      });
      return ReviewResponseDto.fromDomain(updated, currentUser.displayName);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/hide')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Ẩn đánh giá/bình luận vi phạm (Admin)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: ReviewResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy đánh giá.' })
  async hide(@Param('id') id: string): Promise<ReviewResponseDto> {
    try {
      const hidden = await this.reviewService.hide(id);
      return ReviewResponseDto.fromDomain(hidden);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/show')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Hiển thị lại đánh giá đã bị ẩn (Admin)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: ReviewResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy đánh giá.' })
  async show(@Param('id') id: string): Promise<ReviewResponseDto> {
    try {
      const visible = await this.reviewService.show(id);
      return ReviewResponseDto.fromDomain(visible);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Xóa mềm đánh giá (chủ sở hữu hoặc Admin)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: ReviewResponseDto })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Không có quyền xóa đánh giá này.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy đánh giá.' })
  async softDelete(
    @Param('id') id: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<ReviewResponseDto> {
    try {
      const deleted = await this.reviewService.softDelete(
        id,
        currentUser.id,
        currentUser.role === UserRole.ADMIN,
      );
      return ReviewResponseDto.fromDomain(deleted);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/restore')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Khôi phục đánh giá đã xóa mềm (Admin)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: ReviewResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy đánh giá.' })
  async restore(@Param('id') id: string): Promise<ReviewResponseDto> {
    try {
      const restored = await this.reviewService.restore(id);
      return ReviewResponseDto.fromDomain(restored);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  private handleDomainError(error: unknown): never {
    if (
      error instanceof ReviewNotFoundException ||
      error instanceof UserNotFoundException ||
      error instanceof RecipeNotFoundException
    ) {
      throw new NotFoundException(error.message);
    }
    if (error instanceof ReviewAlreadyExistsException) {
      throw new ConflictException(error.message);
    }
    if (error instanceof ReviewAccessDeniedException) {
      throw new ForbiddenException(error.message);
    }
    if (error instanceof InvalidReviewDataException) {
      throw new BadRequestException(error.message);
    }
    throw error;
  }
}
