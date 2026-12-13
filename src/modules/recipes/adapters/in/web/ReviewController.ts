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
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  REVIEW_SERVICE_PORT,
  type IReviewService,
} from '../../../ports/in/review/IReviewService.js';
import { ReviewNotFoundException } from '../../../domain/exceptions/review/ReviewNotFoundException.js';
import { ReviewAlreadyExistsException } from '../../../domain/exceptions/review/ReviewAlreadyExistsException.js';
import { ReviewAccessDeniedException } from '../../../domain/exceptions/review/ReviewAccessDeniedException.js';
import { InvalidReviewDataException } from '../../../domain/exceptions/review/InvalidReviewDataException.js';
import { UserNotFoundException } from '../../../domain/exceptions/user/UserNotFoundException.js';
import { RecipeNotFoundException } from '../../../domain/exceptions/recipe/RecipeNotFoundException.js';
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
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Gửi đánh giá (1-5 sao) và bình luận cho công thức' })
  @ApiResponse({ status: HttpStatus.CREATED, type: ReviewResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Điểm sao hoặc bình luận không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy user hoặc công thức.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Người dùng đã đánh giá công thức này.' })
  async create(@Body() dto: CreateReviewDto): Promise<ReviewResponseDto> {
    try {
      const created = await this.reviewService.create(dto);
      return ReviewResponseDto.fromDomain(created);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Get('recipe/:recipeId')
  @ApiOperation({ summary: 'Lấy danh sách đánh giá & bình luận của một công thức' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiQuery({ name: 'includeHidden', required: false, type: Boolean })
  @ApiResponse({ status: HttpStatus.OK, type: [ReviewResponseDto] })
  async findByRecipe(
    @Param('recipeId') recipeId: string,
    @Query('includeHidden') includeHidden?: string,
  ): Promise<ReviewResponseDto[]> {
    const reviews = await this.reviewService.getByRecipeId(recipeId, includeHidden === 'true');
    return reviews.map((review) => ReviewResponseDto.fromDomain(review));
  }

  @Get('recipe/:recipeId/summary')
  @ApiOperation({ summary: 'Lấy điểm sao trung bình và tổng số đánh giá của công thức' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: ReviewRatingSummaryResponseDto })
  async getRatingSummary(
    @Param('recipeId') recipeId: string,
  ): Promise<ReviewRatingSummaryResponseDto> {
    const summary = await this.reviewService.getRatingSummary(recipeId);
    return { recipeId, ...summary };
  }

  @Get('user/:userId')
  @ApiOperation({ summary: 'Lấy tất cả đánh giá của một người dùng' })
  @ApiParam({ name: 'userId', type: String })
  @ApiQuery({ name: 'includeDeleted', required: false, type: Boolean })
  @ApiResponse({ status: HttpStatus.OK, type: [ReviewResponseDto] })
  async findByUser(
    @Param('userId') userId: string,
    @Query('includeDeleted') includeDeleted?: string,
  ): Promise<ReviewResponseDto[]> {
    const reviews = await this.reviewService.getByUserId(userId, includeDeleted === 'true');
    return reviews.map((review) => ReviewResponseDto.fromDomain(review));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy chi tiết một đánh giá theo ID' })
  @ApiParam({ name: 'id', type: String })
  @ApiQuery({ name: 'includeDeleted', required: false, type: Boolean })
  @ApiResponse({ status: HttpStatus.OK, type: ReviewResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy đánh giá.' })
  async findOne(
    @Param('id') id: string,
    @Query('includeDeleted') includeDeleted?: string,
  ): Promise<ReviewResponseDto> {
    try {
      const review = await this.reviewService.getById(id, includeDeleted === 'true');
      return ReviewResponseDto.fromDomain(review);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật điểm sao hoặc bình luận (chủ sở hữu)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: ReviewResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Không phải chủ sở hữu đánh giá.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy đánh giá.' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateReviewDto,
  ): Promise<ReviewResponseDto> {
    try {
      const updated = await this.reviewService.update(id, dto.userId, {
        rating: dto.rating,
        comment: dto.comment,
      });
      return ReviewResponseDto.fromDomain(updated);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/hide')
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
  @ApiOperation({ summary: 'Xóa mềm đánh giá (chủ sở hữu hoặc Admin)' })
  @ApiParam({ name: 'id', type: String })
  @ApiQuery({ name: 'userId', required: true, type: String })
  @ApiQuery({ name: 'isAdmin', required: false, type: Boolean })
  @ApiResponse({ status: HttpStatus.OK, type: ReviewResponseDto })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Không có quyền xóa đánh giá này.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy đánh giá.' })
  async softDelete(
    @Param('id') id: string,
    @Query('userId') userId: string,
    @Query('isAdmin') isAdmin?: string,
  ): Promise<ReviewResponseDto> {
    if (!userId && isAdmin !== 'true') {
      throw new BadRequestException('userId query parameter is required');
    }
    try {
      const deleted = await this.reviewService.softDelete(id, userId ?? '', isAdmin === 'true');
      return ReviewResponseDto.fromDomain(deleted);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/restore')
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
