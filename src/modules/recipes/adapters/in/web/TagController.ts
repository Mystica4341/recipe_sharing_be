import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserRole } from '../../../domain/enums/user/UserRole.js';
import { JwtAuthGuard } from '../../../../../shared/auth/JwtAuthGuard.js';
import { RolesGuard } from '../../../../../shared/auth/RolesGuard.js';
import { Roles } from '../../../../../shared/auth/RolesDecorator.js';
import {
  TAG_SERVICE_PORT,
  type ITagService,
} from '../../../ports/in/tag/ITagService.js';
import { TagNotFoundException } from '../../../domain/exceptions/tag/TagNotFoundException.js';
import { TagAlreadyExistsException } from '../../../domain/exceptions/tag/TagAlreadyExistsException.js';
import { InvalidTagDataException } from '../../../domain/exceptions/tag/InvalidTagDataException.js';
import { CreateTagDto } from './dto/tag/CreateTagDto.js';
import { UpdateTagDto } from './dto/tag/UpdateTagDto.js';
import { TagResponseDto } from './dto/tag/TagResponseDto.js';

@ApiTags('tags')
@Controller('tags')
export class TagController {
  constructor(
    @Inject(TAG_SERVICE_PORT)
    private readonly tagService: ITagService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Tạo thẻ (tag) mới (Admin)' })
  @ApiResponse({ status: HttpStatus.CREATED, type: TagResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu tag không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Tên hoặc slug tag đã tồn tại.' })
  async create(@Body() dto: CreateTagDto): Promise<TagResponseDto> {
    try {
      const created = await this.tagService.create(dto);
      return TagResponseDto.fromDomain(created);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách tất cả các thẻ (tags)' })
  @ApiResponse({ status: HttpStatus.OK, type: [TagResponseDto] })
  async findAll(): Promise<TagResponseDto[]> {
    const tags = await this.tagService.getAll();
    return tags.map((tag) => TagResponseDto.fromDomain(tag));
  }

  @Get('slug/:slug')
  @ApiOperation({ summary: 'Lấy chi tiết tag theo slug' })
  @ApiParam({ name: 'slug', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: TagResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy tag.' })
  async findBySlug(@Param('slug') slug: string): Promise<TagResponseDto> {
    try {
      const tag = await this.tagService.getBySlug(slug);
      return TagResponseDto.fromDomain(tag);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy chi tiết tag theo ID' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: TagResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy tag.' })
  async findOne(@Param('id') id: string): Promise<TagResponseDto> {
    try {
      const tag = await this.tagService.getById(id);
      return TagResponseDto.fromDomain(tag);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Cập nhật tag (Admin)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: TagResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy tag.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Tên hoặc slug mới bị trùng.' })
  async update(@Param('id') id: string, @Body() dto: UpdateTagDto): Promise<TagResponseDto> {
    try {
      const updated = await this.tagService.update(id, dto);
      return TagResponseDto.fromDomain(updated);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa tag (Admin)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Đã xóa tag.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy tag.' })
  async delete(@Param('id') id: string): Promise<void> {
    try {
      await this.tagService.delete(id);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  private handleDomainError(error: unknown): never {
    if (error instanceof TagNotFoundException) {
      throw new NotFoundException(error.message);
    }
    if (error instanceof TagAlreadyExistsException) {
      throw new ConflictException(error.message);
    }
    if (error instanceof InvalidTagDataException) {
      throw new BadRequestException(error.message);
    }
    throw error;
  }
}
