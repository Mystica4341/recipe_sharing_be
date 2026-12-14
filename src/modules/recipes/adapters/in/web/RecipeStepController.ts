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
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  RECIPE_STEP_SERVICE_PORT,
  type IRecipeStepService,
} from '../../../ports/in/recipe/IRecipeStepService.js';
import { RecipeNotFoundException } from '../../../domain/exceptions/recipe/RecipeNotFoundException.js';
import { RecipeStepNotFoundException } from '../../../domain/exceptions/recipe/RecipeStepNotFoundException.js';
import { RecipeStepNumberAlreadyExistsException } from '../../../domain/exceptions/recipe/RecipeStepNumberAlreadyExistsException.js';
import { InvalidRecipeDataException } from '../../../domain/exceptions/recipe/InvalidRecipeDataException.js';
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
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách các bước nấu (đã sắp xếp tăng dần) của công thức' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: [RecipeStepResponseDto] })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async findByRecipe(@Param('recipeId') recipeId: string): Promise<RecipeStepResponseDto[]> {
    try {
      const steps = await this.stepService.getByRecipeId(recipeId);
      return steps.map((step) => ({
        id: step.id,
        stepNumber: step.stepNumber,
        instruction: step.instruction,
        imageUrl: step.imageUrl,
      }));
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Thêm một bước nấu mới vào công thức (tự đánh số nếu bỏ trống)' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiResponse({ status: HttpStatus.CREATED, type: RecipeStepResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu bước nấu không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Số thứ tự bước đã tồn tại.' })
  async add(
    @Param('recipeId') recipeId: string,
    @Body() dto: AddRecipeStepDto,
  ): Promise<RecipeStepResponseDto> {
    try {
      const created = await this.stepService.add(recipeId, dto);
      return {
        id: created.id,
        stepNumber: created.stepNumber,
        instruction: created.instruction,
        imageUrl: created.imageUrl,
      };
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch('reorder')
  @ApiOperation({ summary: 'Sắp xếp lại thứ tự toàn bộ các bước nấu của công thức (an toàn transaction)' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: [RecipeStepResponseDto] })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Danh sách stepIds không khớp.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async reorder(
    @Param('recipeId') recipeId: string,
    @Body() dto: ReorderRecipeStepsDto,
  ): Promise<RecipeStepResponseDto[]> {
    try {
      const reordered = await this.stepService.reorder(recipeId, dto.stepIds ?? []);
      return reordered.map((step) => ({
        id: step.id,
        stepNumber: step.stepNumber,
        instruction: step.instruction,
        imageUrl: step.imageUrl,
      }));
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật nội dung, ảnh hoặc thứ tự của một bước nấu' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: RecipeStepResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức hoặc bước nấu.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Số thứ tự bước mới bị trùng.' })
  async update(
    @Param('recipeId') recipeId: string,
    @Param('id') id: string,
    @Body() dto: UpdateRecipeStepDto,
  ): Promise<RecipeStepResponseDto> {
    try {
      const updated = await this.stepService.update(recipeId, id, dto);
      return {
        id: updated.id,
        stepNumber: updated.stepNumber,
        instruction: updated.instruction,
        imageUrl: updated.imageUrl,
      };
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa một bước nấu khỏi công thức' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Đã xóa bước nấu.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức hoặc bước nấu.' })
  async delete(@Param('recipeId') recipeId: string, @Param('id') id: string): Promise<void> {
    try {
      await this.stepService.delete(recipeId, id);
    } catch (error) {
      this.handleDomainError(error);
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
