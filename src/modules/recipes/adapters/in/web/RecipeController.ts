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
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  RECIPE_SERVICE_PORT,
  type IRecipeService,
} from '../../../ports/in/recipe/IRecipeService.js';
import { type RecipeSortBy } from '../../../ports/in/recipe/IGetRecipeUseCase.js';
import { RecipeDifficulty } from '../../../domain/enums/recipe/RecipeDifficulty.js';
import { RecipeStatus } from '../../../domain/enums/recipe/RecipeStatus.js';
import { RecipeNotFoundException } from '../../../domain/exceptions/recipe/RecipeNotFoundException.js';
import { RecipeSlugAlreadyExistsException } from '../../../domain/exceptions/recipe/RecipeSlugAlreadyExistsException.js';
import { InvalidRecipeDataException } from '../../../domain/exceptions/recipe/InvalidRecipeDataException.js';
import { CreateRecipeDto } from './dto/CreateRecipeDto.js';
import { UpdateRecipeDto } from './dto/UpdateRecipeDto.js';
import { RecipeResponseDto } from './dto/RecipeResponseDto.js';
import { PaginatedRecipesResponseDto } from './dto/PaginatedRecipesResponseDto.js';

@ApiTags('recipes')
@Controller('recipes')
export class RecipeController {
  constructor(
    @Inject(RECIPE_SERVICE_PORT)
    private readonly recipeService: IRecipeService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Tạo công thức món ăn mới (trạng thái DRAFT)' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Công thức đã được tạo thành công.',
    type: RecipeResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu công thức không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Slug công thức đã tồn tại.' })
  async create(@Body() dto: CreateRecipeDto): Promise<RecipeResponseDto> {
    try {
      const created = await this.recipeService.create(dto);
      return RecipeResponseDto.fromDomain(created);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Get('search')
  @ApiOperation({ summary: 'Tìm kiếm & lọc công thức đa tiêu chí có phân trang' })
  @ApiQuery({ name: 'keyword', required: false, type: String })
  @ApiQuery({ name: 'category', required: false, type: String })
  @ApiQuery({ name: 'tag', required: false, type: String })
  @ApiQuery({ name: 'difficulty', required: false, enum: RecipeDifficulty })
  @ApiQuery({ name: 'region', required: false, type: String })
  @ApiQuery({ name: 'minCookingTime', required: false, type: Number })
  @ApiQuery({ name: 'maxCookingTime', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: RecipeStatus })
  @ApiQuery({ name: 'includeDeleted', required: false, type: Boolean })
  @ApiQuery({ name: 'sortBy', required: false, enum: ['latest', 'mostViewed', 'cookingTime'] })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Kết quả tìm kiếm công thức có phân trang.',
    type: PaginatedRecipesResponseDto,
  })
  async search(
    @Query('keyword') keyword?: string,
    @Query('category') category?: string,
    @Query('tag') tag?: string,
    @Query('difficulty') difficulty?: RecipeDifficulty,
    @Query('region') region?: string,
    @Query('minCookingTime') minCookingTime?: string,
    @Query('maxCookingTime') maxCookingTime?: string,
    @Query('status') status?: RecipeStatus,
    @Query('includeDeleted') includeDeleted?: string,
    @Query('sortBy') sortBy?: RecipeSortBy,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<PaginatedRecipesResponseDto> {
    const result = await this.recipeService.search({
      keyword,
      category,
      tag,
      difficulty,
      region,
      minCookingTime: this.parseOptionalNumber(minCookingTime),
      maxCookingTime: this.parseOptionalNumber(maxCookingTime),
      status,
      includeDeleted: includeDeleted === 'true',
      sortBy,
      page: this.parseOptionalNumber(page),
      limit: this.parseOptionalNumber(limit),
    });
    return PaginatedRecipesResponseDto.fromDomain(result);
  }

  @Get('top')
  @ApiOperation({ summary: 'Lấy top công thức được xem nhiều nhất (đã xuất bản)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Số lượng (mặc định: 5)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Danh sách công thức nổi bật.',
    type: [RecipeResponseDto],
  })
  async getTopViewed(@Query('limit') limit?: string): Promise<RecipeResponseDto[]> {
    const recipes = await this.recipeService.getTopViewed(this.parseOptionalNumber(limit) ?? 5);
    return recipes.map((recipe) => RecipeResponseDto.fromDomain(recipe));
  }

  @Get('slug/:slug')
  @ApiOperation({ summary: 'Lấy chi tiết công thức theo slug' })
  @ApiParam({ name: 'slug', description: 'Slug của công thức', type: String })
  @ApiQuery({ name: 'onlyPublished', required: false, type: Boolean })
  @ApiQuery({ name: 'incrementView', required: false, type: Boolean })
  @ApiResponse({ status: HttpStatus.OK, type: RecipeResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async findBySlug(
    @Param('slug') slug: string,
    @Query('onlyPublished') onlyPublished?: string,
    @Query('incrementView') incrementView?: string,
  ): Promise<RecipeResponseDto> {
    try {
      const recipe = await this.recipeService.getBySlug(slug, {
        onlyPublished: onlyPublished === 'true',
        incrementView: incrementView === 'true',
      });
      return RecipeResponseDto.fromDomain(recipe);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách tất cả các công thức món ăn' })
  @ApiQuery({ name: 'includeDeleted', required: false, type: Boolean })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Danh sách các công thức.',
    type: [RecipeResponseDto],
  })
  async findAll(@Query('includeDeleted') includeDeleted?: string): Promise<RecipeResponseDto[]> {
    const recipes = await this.recipeService.getAll(includeDeleted === 'true');
    return recipes.map((recipe) => RecipeResponseDto.fromDomain(recipe));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Lấy thông tin chi tiết một công thức theo ID' })
  @ApiParam({ name: 'id', description: 'Mã ID của công thức', type: String })
  @ApiQuery({ name: 'includeDeleted', required: false, type: Boolean })
  @ApiQuery({ name: 'onlyPublished', required: false, type: Boolean })
  @ApiQuery({ name: 'incrementView', required: false, type: Boolean })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Thông tin chi tiết công thức.',
    type: RecipeResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Không tìm thấy công thức với ID được cung cấp.',
  })
  async findOne(
    @Param('id') id: string,
    @Query('includeDeleted') includeDeleted?: string,
    @Query('onlyPublished') onlyPublished?: string,
    @Query('incrementView') incrementView?: string,
  ): Promise<RecipeResponseDto> {
    try {
      const recipe = await this.recipeService.getById(id, {
        includeDeleted: includeDeleted === 'true',
        onlyPublished: onlyPublished === 'true',
        incrementView: incrementView === 'true',
      });
      return RecipeResponseDto.fromDomain(recipe);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật thông tin, nguyên liệu hoặc các bước nấu của công thức' })
  @ApiParam({ name: 'id', description: 'Mã ID của công thức', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: RecipeResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu cập nhật không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Slug mới bị trùng lặp.' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateRecipeDto,
  ): Promise<RecipeResponseDto> {
    try {
      const updated = await this.recipeService.update(id, dto);
      return RecipeResponseDto.fromDomain(updated);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/publish')
  @ApiOperation({ summary: 'Xuất bản công thức (PUBLISHED)' })
  @ApiParam({ name: 'id', description: 'Mã ID của công thức', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: RecipeResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Thiếu nguyên liệu hoặc bước nấu.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async publish(@Param('id') id: string): Promise<RecipeResponseDto> {
    try {
      const published = await this.recipeService.publish(id);
      return RecipeResponseDto.fromDomain(published);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/hide')
  @ApiOperation({ summary: 'Ẩn công thức khỏi trang công khai (HIDDEN)' })
  @ApiParam({ name: 'id', description: 'Mã ID của công thức', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: RecipeResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async hide(@Param('id') id: string): Promise<RecipeResponseDto> {
    try {
      const hidden = await this.recipeService.hide(id);
      return RecipeResponseDto.fromDomain(hidden);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/draft')
  @ApiOperation({ summary: 'Chuyển công thức về trạng thái bản nháp (DRAFT)' })
  @ApiParam({ name: 'id', description: 'Mã ID của công thức', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: RecipeResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async moveToDraft(@Param('id') id: string): Promise<RecipeResponseDto> {
    try {
      const draft = await this.recipeService.moveToDraft(id);
      return RecipeResponseDto.fromDomain(draft);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Xóa mềm công thức (DELETED)' })
  @ApiParam({ name: 'id', description: 'Mã ID của công thức', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: RecipeResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async softDelete(@Param('id') id: string): Promise<RecipeResponseDto> {
    try {
      const deleted = await this.recipeService.softDelete(id);
      return RecipeResponseDto.fromDomain(deleted);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Khôi phục công thức đã xóa mềm về trạng thái DRAFT' })
  @ApiParam({ name: 'id', description: 'Mã ID của công thức', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: RecipeResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async restore(@Param('id') id: string): Promise<RecipeResponseDto> {
    try {
      const restored = await this.recipeService.restore(id);
      return RecipeResponseDto.fromDomain(restored);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  private parseOptionalNumber(value?: string): number | undefined {
    if (value === undefined || value.trim() === '') {
      return undefined;
    }
    const parsed = Number(value);
    return Number.isNaN(parsed) ? undefined : parsed;
  }

  private handleDomainError(error: unknown): never {
    if (error instanceof RecipeNotFoundException) {
      throw new NotFoundException(error.message);
    }
    if (error instanceof RecipeSlugAlreadyExistsException) {
      throw new ConflictException(error.message);
    }
    if (error instanceof InvalidRecipeDataException) {
      throw new BadRequestException(error.message);
    }
    throw error;
  }
}
