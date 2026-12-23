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
  RECIPE_SERVICE_PORT,
  type IRecipeService,
} from '../../../ports/in/recipe/IRecipeService.js';
import { type RecipeSortBy } from '../../../ports/in/recipe/IGetRecipeUseCase.js';
import { RecipeDifficulty } from '../../../domain/enums/recipe/RecipeDifficulty.js';
import { RecipeStatus } from '../../../domain/enums/recipe/RecipeStatus.js';
import { UserRole } from '../../../domain/enums/user/UserRole.js';
import { RecipeNotFoundException } from '../../../domain/exceptions/recipe/RecipeNotFoundException.js';
import { RecipeSlugAlreadyExistsException } from '../../../domain/exceptions/recipe/RecipeSlugAlreadyExistsException.js';
import { InvalidRecipeDataException } from '../../../domain/exceptions/recipe/InvalidRecipeDataException.js';
import { JwtAuthGuard } from '../../../../../shared/auth/JwtAuthGuard.js';
import { OptionalJwtAuthGuard } from '../../../../../shared/auth/OptionalJwtAuthGuard.js';
import { RolesGuard } from '../../../../../shared/auth/RolesGuard.js';
import { Roles } from '../../../../../shared/auth/RolesDecorator.js';
import { CurrentUser } from '../../../../../shared/auth/CurrentUserDecorator.js';
import { type AuthenticatedUser } from '../../../../../shared/auth/AuthenticatedUser.js';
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
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.CHEF)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Tạo công thức món ăn mới (Chef / Admin)' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Công thức đã được tạo thành công.',
    type: RecipeResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu công thức không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Slug công thức đã tồn tại.' })
  async create(
    @Body() dto: CreateRecipeDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<RecipeResponseDto> {
    try {
      const authorId =
        currentUser.role === UserRole.ADMIN && dto.authorId ? dto.authorId : currentUser.id;
      const created = await this.recipeService.create({
        title: dto.title,
        slug: dto.slug,
        description: dto.description,
        thumbnailUrl: dto.thumbnailUrl,
        videoUrl: dto.videoUrl,
        cookingTimeMinutes: dto.cookingTimeMinutes,
        servings: dto.servings,
        difficulty: dto.difficulty,
        region: dto.region,
        categories: dto.categories,
        tags: dto.tags,
        ingredients: dto.ingredients,
        steps: dto.steps,
        authorId,
      });
      return RecipeResponseDto.fromDomain(created);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Get('search')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Tìm kiếm & lọc công thức đa tiêu chí có phân trang (Public)' })
  @ApiQuery({ name: 'keyword', required: false, type: String })
  @ApiQuery({ name: 'category', required: false, type: String })
  @ApiQuery({ name: 'tag', required: false, type: String })
  @ApiQuery({ name: 'authorId', required: false, type: String })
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
    @CurrentUser() currentUser?: AuthenticatedUser,
    @Query('keyword') keyword?: string,
    @Query('category') category?: string,
    @Query('tag') tag?: string,
    @Query('authorId') authorId?: string,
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
    const canManageRecipes = this.isEditor(currentUser);
    const result = await this.recipeService.search({
      keyword,
      category,
      tag,
      authorId,
      difficulty,
      region,
      minCookingTime: this.parseOptionalNumber(minCookingTime),
      maxCookingTime: this.parseOptionalNumber(maxCookingTime),
      status: canManageRecipes ? status : RecipeStatus.PUBLISHED,
      includeDeleted: canManageRecipes && includeDeleted === 'true',
      sortBy,
      page: this.parseOptionalNumber(page),
      limit: this.parseOptionalNumber(limit),
    });
    return PaginatedRecipesResponseDto.fromDomain(result);
  }

  @Get('top')
  @ApiOperation({ summary: 'Lấy top công thức được xem nhiều nhất (Public)' })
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
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Lấy chi tiết công thức theo slug (Public cho bài PUBLISHED)' })
  @ApiParam({ name: 'slug', description: 'Slug của công thức', type: String })
  @ApiQuery({ name: 'onlyPublished', required: false, type: Boolean })
  @ApiQuery({ name: 'incrementView', required: false, type: Boolean })
  @ApiResponse({ status: HttpStatus.OK, type: RecipeResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async findBySlug(
    @Param('slug') slug: string,
    @CurrentUser() currentUser?: AuthenticatedUser,
    @Query('onlyPublished') onlyPublished?: string,
    @Query('incrementView') incrementView?: string,
  ): Promise<RecipeResponseDto> {
    try {
      const canManageRecipes = this.isEditor(currentUser);
      const recipe = await this.recipeService.getBySlug(slug, {
        onlyPublished: canManageRecipes ? onlyPublished === 'true' : true,
        incrementView: incrementView === 'true',
      });
      return RecipeResponseDto.fromDomain(recipe);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary: 'Lấy danh sách công thức (Khách chỉ thấy bài PUBLISHED; Chef/Admin thấy đầy đủ)',
  })
  @ApiQuery({ name: 'includeDeleted', required: false, type: Boolean })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Danh sách các công thức.',
    type: [RecipeResponseDto],
  })
  async findAll(
    @CurrentUser() currentUser?: AuthenticatedUser,
    @Query('includeDeleted') includeDeleted?: string,
  ): Promise<RecipeResponseDto[]> {
    const canManageRecipes = this.isEditor(currentUser);
    const recipes = await this.recipeService.getAll(canManageRecipes && includeDeleted === 'true');
    const visible = canManageRecipes
      ? recipes
      : recipes.filter((recipe) => recipe.status === RecipeStatus.PUBLISHED);
    return visible.map((recipe) => RecipeResponseDto.fromDomain(recipe));
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Lấy thông tin chi tiết một công thức theo ID (Public cho bài PUBLISHED)' })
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
    @CurrentUser() currentUser?: AuthenticatedUser,
    @Query('includeDeleted') includeDeleted?: string,
    @Query('onlyPublished') onlyPublished?: string,
    @Query('incrementView') incrementView?: string,
  ): Promise<RecipeResponseDto> {
    try {
      const canManageRecipes = this.isEditor(currentUser);
      const recipe = await this.recipeService.getById(id, {
        includeDeleted: canManageRecipes && includeDeleted === 'true',
        onlyPublished: canManageRecipes ? onlyPublished === 'true' : true,
        incrementView: incrementView === 'true',
      });
      return RecipeResponseDto.fromDomain(recipe);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.CHEF)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Cập nhật thông tin công thức (Chef chính chủ / Admin)' })
  @ApiParam({ name: 'id', description: 'Mã ID của công thức', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: RecipeResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu cập nhật không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Không có quyền sửa công thức này.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Slug mới bị trùng lặp.' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateRecipeDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<RecipeResponseDto> {
    try {
      await this.assertCanModifyRecipe(id, currentUser);
      const updated = await this.recipeService.update(id, dto);
      return RecipeResponseDto.fromDomain(updated);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/publish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.CHEF)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Xuất bản công thức (PUBLISHED — Chef chính chủ / Admin)' })
  @ApiParam({ name: 'id', description: 'Mã ID của công thức', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: RecipeResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Thiếu nguyên liệu hoặc bước nấu.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async publish(
    @Param('id') id: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<RecipeResponseDto> {
    try {
      await this.assertCanModifyRecipe(id, currentUser);
      const published = await this.recipeService.publish(id);
      return RecipeResponseDto.fromDomain(published);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/hide')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.CHEF)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Ẩn công thức khỏi trang công khai (HIDDEN — Chef chính chủ / Admin)' })
  @ApiParam({ name: 'id', description: 'Mã ID của công thức', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: RecipeResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async hide(
    @Param('id') id: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<RecipeResponseDto> {
    try {
      await this.assertCanModifyRecipe(id, currentUser);
      const hidden = await this.recipeService.hide(id);
      return RecipeResponseDto.fromDomain(hidden);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id/draft')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.CHEF)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Chuyển công thức về bản nháp (DRAFT — Chef chính chủ / Admin)' })
  @ApiParam({ name: 'id', description: 'Mã ID của công thức', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: RecipeResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async moveToDraft(
    @Param('id') id: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<RecipeResponseDto> {
    try {
      await this.assertCanModifyRecipe(id, currentUser);
      const draft = await this.recipeService.moveToDraft(id);
      return RecipeResponseDto.fromDomain(draft);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Xóa mềm công thức (Admin only)' })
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
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Khôi phục công thức đã xóa mềm về DRAFT (Admin only)' })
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

  private isEditor(user?: AuthenticatedUser): boolean {
    return user?.role === UserRole.ADMIN || user?.role === UserRole.CHEF;
  }

  private async assertCanModifyRecipe(
    recipeId: string,
    currentUser: AuthenticatedUser,
  ): Promise<void> {
    if (currentUser.role === UserRole.ADMIN) {
      return;
    }
    const existing = await this.recipeService.getById(recipeId, { includeDeleted: false });
    if (existing.authorId !== currentUser.id) {
      throw new ForbiddenException('You can only modify your own recipes');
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
