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
  CATEGORY_SERVICE_PORT,
  type ICategoryService,
} from '../../../ports/in/category/ICategoryService.js';
import { CategoryNotFoundException } from '../../../domain/exceptions/category/CategoryNotFoundException.js';
import { CategoryAlreadyExistsException } from '../../../domain/exceptions/category/CategoryAlreadyExistsException.js';
import { InvalidCategoryDataException } from '../../../domain/exceptions/category/InvalidCategoryDataException.js';
import { CreateCategoryDto } from './dto/category/CreateCategoryDto.js';
import { UpdateCategoryDto } from './dto/category/UpdateCategoryDto.js';
import { CategoryResponseDto } from './dto/category/CategoryResponseDto.js';

@ApiTags('categories')
@Controller('categories')
export class CategoryController {
  constructor(
    @Inject(CATEGORY_SERVICE_PORT)
    private readonly categoryService: ICategoryService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Tạo danh mục món ăn mới (Admin)' })
  @ApiResponse({ status: HttpStatus.CREATED, type: CategoryResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu danh mục không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Tên hoặc slug danh mục đã tồn tại.' })
  async create(@Body() dto: CreateCategoryDto): Promise<CategoryResponseDto> {
    try {
      const created = await this.categoryService.create(dto);
      return CategoryResponseDto.fromDomain(created);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách tất cả các danh mục món ăn' })
  @ApiResponse({ status: HttpStatus.OK, type: [CategoryResponseDto] })
  async findAll(): Promise<CategoryResponseDto[]> {
    const categories = await this.categoryService.getAll();
    return categories.map((category) => CategoryResponseDto.fromDomain(category));
  }

  @Get('slug/:slug')
  @ApiOperation({ summary: 'Lấy chi tiết danh mục theo slug' })
  @ApiParam({ name: 'slug', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: CategoryResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy danh mục.' })
  async findBySlug(@Param('slug') slug: string): Promise<CategoryResponseDto> {
    try {
      const category = await this.categoryService.getBySlug(slug);
      return CategoryResponseDto.fromDomain(category);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy chi tiết danh mục theo ID' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: CategoryResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy danh mục.' })
  async findOne(@Param('id') id: string): Promise<CategoryResponseDto> {
    try {
      const category = await this.categoryService.getById(id);
      return CategoryResponseDto.fromDomain(category);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Cập nhật danh mục món ăn (Admin)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: CategoryResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy danh mục.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Tên hoặc slug mới bị trùng.' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateCategoryDto,
  ): Promise<CategoryResponseDto> {
    try {
      const updated = await this.categoryService.update(id, dto);
      return CategoryResponseDto.fromDomain(updated);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa danh mục món ăn (Admin)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Đã xóa danh mục.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy danh mục.' })
  async delete(@Param('id') id: string): Promise<void> {
    try {
      await this.categoryService.delete(id);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  private handleDomainError(error: unknown): never {
    if (error instanceof CategoryNotFoundException) {
      throw new NotFoundException(error.message);
    }
    if (error instanceof CategoryAlreadyExistsException) {
      throw new ConflictException(error.message);
    }
    if (error instanceof InvalidCategoryDataException) {
      throw new BadRequestException(error.message);
    }
    throw error;
  }
}
