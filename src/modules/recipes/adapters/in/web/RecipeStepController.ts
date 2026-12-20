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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  RECIPE_STEP_SERVICE_PORT,
  type IRecipeStepService,
} from '../../../ports/in/recipe/IRecipeStepService.js';
import {
  RECIPE_SERVICE_PORT,
  type IRecipeService,
} from '../../../ports/in/recipe/IRecipeService.js';
import { UserRole } from '../../../domain/enums/user/UserRole.js';
import { RecipeNotFoundException } from '../../../domain/exceptions/recipe/RecipeNotFoundException.js';
import { RecipeStepNotFoundException } from '../../../domain/exceptions/recipe/RecipeStepNotFoundException.js';
import { RecipeStepNumberAlreadyExistsException } from '../../../domain/exceptions/recipe/RecipeStepNumberAlreadyExistsException.js';
import { InvalidRecipeDataException } from '../../../domain/exceptions/recipe/InvalidRecipeDataException.js';
import { JwtAuthGuard } from '../../../../../shared/auth/JwtAuthGuard.js';
import { RolesGuard } from '../../../../../shared/auth/RolesGuard.js';
import { Roles } from '../../../../../shared/auth/RolesDecorator.js';
import { CurrentUser } from '../../../../../shared/auth/CurrentUserDecorator.js';
import { type AuthenticatedUser } from '../../../../../shared/auth/AuthenticatedUser.js';
import { AddRecipeStepDto } from './dto/AddRecipeStepDto.js';
import { UpdateRecipeStepDto } from './dto/UpdateRecipeStepDto.js';
import { ReorderRecipeStepsDto } from './dto/ReorderRecipeStepsDto.js';
import { RecipeStepResponseDto } from './dto/RecipeResponseDto.js';

@ApiTags('recipe-steps')
@Controller('recipes/:recipeId/steps')
export class RecipeStepController {
  constructor(
    @Inject(RECIPE_STEP_SERVICE_PORT)
    private readonly stepService: IRecipeStepService,
    @Inject(RECIPE_SERVICE_PORT)
    private readonly recipeService: IRecipeService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách các bước nấu (đã sắp xếp tăng dần — Public)' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: [RecipeStepResponseDto] })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async findByRecipe(@Param('recipeId') recipeId: string): Promise<RecipeStepResponseDto[]> {
    try {
      const steps = await this.stepService.getByRecipeId(recipeId);
      return steps.map((step) => ({
        id: step.id,
        stepNumber: step.stepNumber,
        stepLabel: step.stepLabel,
        instruction: step.instruction,
        imageUrl: step.imageUrl,
      }));
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.CHEF)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Thêm bước nấu mới vào công thức (Chef chính chủ / Admin)' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiResponse({ status: HttpStatus.CREATED, type: RecipeStepResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu bước nấu không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Số thứ tự bước đã tồn tại.' })
  async add(
    @Param('recipeId') recipeId: string,
    @Body() dto: AddRecipeStepDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<RecipeStepResponseDto> {
    try {
      await this.assertCanModifyRecipe(recipeId, currentUser);
      const created = await this.stepService.add(recipeId, dto);
      return {
        id: created.id,
        stepNumber: created.stepNumber,
        stepLabel: created.stepLabel,
        instruction: created.instruction,
        imageUrl: created.imageUrl,
      };
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch('reorder')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.CHEF)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Sắp xếp lại thứ tự các bước nấu (Chef chính chủ / Admin)' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: [RecipeStepResponseDto] })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Danh sách stepIds không khớp.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async reorder(
    @Param('recipeId') recipeId: string,
    @Body() dto: ReorderRecipeStepsDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<RecipeStepResponseDto[]> {
    try {
      await this.assertCanModifyRecipe(recipeId, currentUser);
      const reordered = await this.stepService.reorder(recipeId, dto.stepIds ?? []);
      return reordered.map((step) => ({
        id: step.id,
        stepNumber: step.stepNumber,
        stepLabel: step.stepLabel,
        instruction: step.instruction,
        imageUrl: step.imageUrl,
      }));
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.CHEF)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Cập nhật nội dung, ảnh hoặc thứ tự bước nấu (Chef chính chủ / Admin)' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: RecipeStepResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu không hợp lệ.' })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Không tìm thấy công thức hoặc bước nấu.',
  })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Số thứ tự bước mới bị trùng.' })
  async update(
    @Param('recipeId') recipeId: string,
    @Param('id') id: string,
    @Body() dto: UpdateRecipeStepDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<RecipeStepResponseDto> {
    try {
      await this.assertCanModifyRecipe(recipeId, currentUser);
      const updated = await this.stepService.update(recipeId, id, dto);
      return {
        id: updated.id,
        stepNumber: updated.stepNumber,
        stepLabel: updated.stepLabel,
        instruction: updated.instruction,
        imageUrl: updated.imageUrl,
      };
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.CHEF)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa một bước nấu khỏi công thức (Chef chính chủ / Admin)' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Đã xóa bước nấu.' })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Không tìm thấy công thức hoặc bước nấu.',
  })
  async delete(
    @Param('recipeId') recipeId: string,
    @Param('id') id: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<void> {
    try {
      await this.assertCanModifyRecipe(recipeId, currentUser);
      await this.stepService.delete(recipeId, id);
    } catch (error) {
      this.handleDomainError(error);
    }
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
      throw new ForbiddenException('You can only modify steps of your own recipes');
    }
  }

  private handleDomainError(error: unknown): never {
    if (error instanceof RecipeNotFoundException || error instanceof RecipeStepNotFoundException) {
      throw new NotFoundException(error.message);
    }
    if (error instanceof RecipeStepNumberAlreadyExistsException) {
      throw new ConflictException(error.message);
    }
    if (error instanceof InvalidRecipeDataException) {
      throw new BadRequestException(error.message);
    }
    throw error;
  }
}
