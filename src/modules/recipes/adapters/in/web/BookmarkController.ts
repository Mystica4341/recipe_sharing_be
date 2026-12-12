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
  BOOKMARK_SERVICE_PORT,
  type IBookmarkService,
} from '../../../ports/in/bookmark/IBookmarkService.js';
import { BookmarkNotFoundException } from '../../../domain/exceptions/bookmark/BookmarkNotFoundException.js';
import { BookmarkAlreadyExistsException } from '../../../domain/exceptions/bookmark/BookmarkAlreadyExistsException.js';
import { BookmarkAccessDeniedException } from '../../../domain/exceptions/bookmark/BookmarkAccessDeniedException.js';
import { InvalidBookmarkDataException } from '../../../domain/exceptions/bookmark/InvalidBookmarkDataException.js';
import { UserNotFoundException } from '../../../domain/exceptions/user/UserNotFoundException.js';
import { RecipeNotFoundException } from '../../../domain/exceptions/recipe/RecipeNotFoundException.js';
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
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Lưu công thức vào sổ tay cá nhân (Bookmark)' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Đã lưu công thức thành công.',
    type: BookmarkResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy user hoặc công thức.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Người dùng đã lưu công thức này.' })
  async create(@Body() dto: CreateBookmarkDto): Promise<BookmarkResponseDto> {
    try {
      const created = await this.bookmarkService.create(dto);
      return BookmarkResponseDto.fromDomain(created);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Get('user/:userId')
  @ApiOperation({ summary: 'Lấy danh sách sổ tay công thức đã lưu của người dùng' })
  @ApiParam({ name: 'userId', description: 'Mã ID của người dùng', type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Danh sách công thức đã bookmark.',
    type: [BookmarkResponseDto],
  })
  async findByUser(@Param('userId') userId: string): Promise<BookmarkResponseDto[]> {
    const bookmarks = await this.bookmarkService.getByUserId(userId);
    return bookmarks.map((bookmark) => BookmarkResponseDto.fromDomain(bookmark));
  }

  @Get('recipe/:recipeId/count')
  @ApiOperation({ summary: 'Đếm tổng số lượt lưu (bookmark) của một công thức' })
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
  @ApiOperation({ summary: 'Kiểm tra người dùng đã lưu công thức hay chưa' })
  @ApiQuery({ name: 'userId', required: true, type: String })
  @ApiQuery({ name: 'recipeId', required: true, type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Trạng thái đã lưu hay chưa.',
    type: BookmarkStatusResponseDto,
  })
  async checkStatus(
    @Query('userId') userId: string,
    @Query('recipeId') recipeId: string,
  ): Promise<BookmarkStatusResponseDto> {
    if (!userId || !recipeId) {
      throw new BadRequestException('Both userId and recipeId query parameters are required');
    }
    const bookmarked = await this.bookmarkService.isBookmarked(userId, recipeId);
    return { userId, recipeId, bookmarked };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy chi tiết một bookmark theo ID' })
  @ApiParam({ name: 'id', description: 'Mã ID của bookmark', type: String })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Thông tin chi tiết bookmark.',
    type: BookmarkResponseDto,
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy bookmark.' })
  async findOne(@Param('id') id: string): Promise<BookmarkResponseDto> {
    try {
      const bookmark = await this.bookmarkService.getById(id);
      return BookmarkResponseDto.fromDomain(bookmark);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/note')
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
  ): Promise<BookmarkResponseDto> {
    try {
      const updated = await this.bookmarkService.updateNote(id, dto.userId, dto.note);
      return BookmarkResponseDto.fromDomain(updated);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa bookmark theo ID' })
  @ApiParam({ name: 'id', description: 'Mã ID của bookmark', type: String })
  @ApiQuery({ name: 'userId', required: true, description: 'ID chủ sở hữu bookmark', type: String })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Đã xóa bookmark.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Không phải chủ sở hữu bookmark.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy bookmark.' })
  async removeById(@Param('id') id: string, @Query('userId') userId: string): Promise<void> {
    if (!userId) {
      throw new BadRequestException('userId query parameter is required');
    }
    try {
      await this.bookmarkService.removeById(id, userId);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Bỏ lưu công thức theo userId và recipeId' })
  @ApiQuery({ name: 'userId', required: true, type: String })
  @ApiQuery({ name: 'recipeId', required: true, type: String })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Đã bỏ lưu công thức.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy bookmark.' })
  async removeByUserAndRecipe(
    @Query('userId') userId: string,
    @Query('recipeId') recipeId: string,
  ): Promise<void> {
    if (!userId || !recipeId) {
      throw new BadRequestException('Both userId and recipeId query parameters are required');
    }
    try {
      await this.bookmarkService.removeByUserAndRecipe(userId, recipeId);
    } catch (error) {
      this.handleDomainError(error);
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
