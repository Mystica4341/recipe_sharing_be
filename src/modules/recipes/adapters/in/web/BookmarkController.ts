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
  BOOKMARK_SERVICE_PORT,
  type IBookmarkService,
} from '../../../ports/in/bookmark/IBookmarkService.js';
import { UserRole } from '../../../domain/enums/user/UserRole.js';
import { BookmarkNotFoundException } from '../../../domain/exceptions/bookmark/BookmarkNotFoundException.js';
import { BookmarkAlreadyExistsException } from '../../../domain/exceptions/bookmark/BookmarkAlreadyExistsException.js';
import { BookmarkAccessDeniedException } from '../../../domain/exceptions/bookmark/BookmarkAccessDeniedException.js';
import { InvalidBookmarkDataException } from '../../../domain/exceptions/bookmark/InvalidBookmarkDataException.js';
import { UserNotFoundException } from '../../../domain/exceptions/user/UserNotFoundException.js';
import { RecipeNotFoundException } from '../../../domain/exceptions/recipe/RecipeNotFoundException.js';
import { JwtAuthGuard } from '../../../../../shared/auth/JwtAuthGuard.js';
import { CurrentUser } from '../../../../../shared/auth/CurrentUserDecorator.js';
import { type AuthenticatedUser } from '../../../../../shared/auth/AuthenticatedUser.js';
import { CreateBookmarkDto } from './dto/bookmark/CreateBookmarkDto.js';
import { UpdateBookmarkNoteDto } from './dto/bookmark/UpdateBookmarkNoteDto.js';
import { BookmarkResponseDto } from './dto/bookmark/BookmarkResponseDto.js';
import { BookmarkCountResponseDto } from './dto/bookmark/BookmarkCountResponseDto.js';
import { BookmarkStatusResponseDto } from './dto/bookmark/BookmarkStatusResponseDto.js';

@ApiTags('bookmarks')
@Controller('bookmarks')
export class BookmarkController {
  constructor(
    @Inject(BOOKMARK_SERVICE_PORT)
    private readonly bookmarkService: IBookmarkService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Lưu công thức vào sổ tay cá nhân (Yêu cầu đăng nhập)' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Đã lưu công thức thành công.',
    type: BookmarkResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy user hoặc công thức.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Người dùng đã lưu công thức này.' })
  async create(
    @Body() dto: CreateBookmarkDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<BookmarkResponseDto> {
    try {
      const created = await this.bookmarkService.create({
        userId: currentUser.id,
        recipeId: dto.recipeId,
        note: dto.note,
      });
      return BookmarkResponseDto.fromDomain(created);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Get('user/:userId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Lấy danh sách sổ tay công thức đã lưu của người dùng' })
  @ApiParam({ name: 'userId', description: 'Mã ID của người dùng', type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Danh sách công thức đã bookmark.',
    type: [BookmarkResponseDto],
  })
  async findByUser(
    @Param('userId') userId: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<BookmarkResponseDto[]> {
    this.assertSelfOrAdmin(userId, currentUser);
    const bookmarks = await this.bookmarkService.getByUserId(userId);
    return bookmarks.map((bookmark) => BookmarkResponseDto.fromDomain(bookmark));
  }

  @Get('recipe/:recipeId/count')
  @ApiOperation({ summary: 'Đếm tổng số lượt lưu (bookmark) của một công thức (Public)' })
  @ApiParam({ name: 'recipeId', description: 'Mã ID của công thức', type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Tổng số lượt lưu.',
    type: BookmarkCountResponseDto,
  })
  async countByRecipe(@Param('recipeId') recipeId: string): Promise<BookmarkCountResponseDto> {
    const count = await this.bookmarkService.countByRecipeId(recipeId);
    return { recipeId, count };
  }

  @Get('check')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Kiểm tra người dùng đã lưu công thức hay chưa' })
  @ApiQuery({ name: 'userId', required: false, type: String })
  @ApiQuery({ name: 'recipeId', required: true, type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Trạng thái đã lưu hay chưa.',
    type: BookmarkStatusResponseDto,
  })
  async checkStatus(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Query('recipeId') recipeId: string,
    @Query('userId') userId?: string,
  ): Promise<BookmarkStatusResponseDto> {
    if (!recipeId) {
      throw new BadRequestException('recipeId query parameter is required');
    }
    const targetUserId =
      currentUser.role === UserRole.ADMIN && userId ? userId : currentUser.id;
    const bookmarked = await this.bookmarkService.isBookmarked(targetUserId, recipeId);
    return { userId: targetUserId, recipeId, bookmarked };
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Lấy chi tiết một bookmark theo ID (chính chủ hoặc Admin)' })
  @ApiParam({ name: 'id', description: 'Mã ID của bookmark', type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Thông tin chi tiết bookmark.',
    type: BookmarkResponseDto,
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy bookmark.' })
  async findOne(
    @Param('id') id: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<BookmarkResponseDto> {
    try {
      const bookmark = await this.bookmarkService.getById(id);
      this.assertSelfOrAdmin(bookmark.userId, currentUser);
      return BookmarkResponseDto.fromDomain(bookmark);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/note')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Cập nhật ghi chú nấu ăn cá nhân trên bookmark' })
  @ApiParam({ name: 'id', description: 'Mã ID của bookmark', type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Đã cập nhật ghi chú.',
    type: BookmarkResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Ghi chú không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Không phải chủ sở hữu bookmark.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy bookmark.' })
  async updateNote(
    @Param('id') id: string,
    @Body() dto: UpdateBookmarkNoteDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<BookmarkResponseDto> {
    try {
      const updated = await this.bookmarkService.updateNote(id, currentUser.id, dto.note);
      return BookmarkResponseDto.fromDomain(updated);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa bookmark theo ID' })
  @ApiParam({ name: 'id', description: 'Mã ID của bookmark', type: String })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Đã xóa bookmark.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Không phải chủ sở hữu bookmark.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy bookmark.' })
  async removeById(
    @Param('id') id: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<void> {
    try {
      await this.bookmarkService.removeById(id, currentUser.id);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Bỏ lưu công thức theo recipeId của tài khoản đang đăng nhập' })
  @ApiQuery({ name: 'recipeId', required: true, type: String })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Đã bỏ lưu công thức.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy bookmark.' })
  async removeByUserAndRecipe(
    @Query('recipeId') recipeId: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<void> {
    if (!recipeId) {
      throw new BadRequestException('recipeId query parameter is required');
    }
    try {
      await this.bookmarkService.removeByUserAndRecipe(currentUser.id, recipeId);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  private assertSelfOrAdmin(targetUserId: string, currentUser: AuthenticatedUser): void {
    if (currentUser.role !== UserRole.ADMIN && currentUser.id !== targetUserId) {
      throw new ForbiddenException('You can only access your own bookmarks');
    }
  }

  private handleDomainError(error: unknown): never {
    if (
      error instanceof BookmarkNotFoundException ||
      error instanceof UserNotFoundException ||
      error instanceof RecipeNotFoundException
    ) {
      throw new NotFoundException(error.message);
    }
    if (error instanceof BookmarkAlreadyExistsException) {
      throw new ConflictException(error.message);
    }
    if (error instanceof BookmarkAccessDeniedException) {
      throw new ForbiddenException(error.message);
    }
    if (error instanceof InvalidBookmarkDataException) {
      throw new BadRequestException(error.message);
    }
    throw error;
  }
}
