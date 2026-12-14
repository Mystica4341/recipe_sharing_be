import {
  BadRequestException,
  Body,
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
  RECIPE_INGREDIENT_SERVICE_PORT,
  type IRecipeIngredientService,
} from '../../../ports/in/recipe/IRecipeIngredientService.js';
import { RecipeNotFoundException } from '../../../domain/exceptions/recipe/RecipeNotFoundException.js';
import { RecipeIngredientNotFoundException } from '../../../domain/exceptions/recipe/RecipeIngredientNotFoundException.js';
import { InvalidRecipeDataException } from '../../../domain/exceptions/recipe/InvalidRecipeDataException.js';
import { CreateRecipeIngredientDto } from './dto/CreateRecipeDto.js';
import { UpdateRecipeIngredientDto } from './dto/UpdateRecipeIngredientDto.js';
import { RecipeIngredientResponseDto } from './dto/RecipeResponseDto.js';

@ApiTags('recipe-ingredients')
@Controller('recipes/:recipeId/ingredients')
export class RecipeIngredientController {
  constructor(
    @Inject(RECIPE_INGREDIENT_SERVICE_PORT)
    private readonly ingredientService: IRecipeIngredientService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lấy danh sách nguyên liệu của một công thức' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: [RecipeIngredientResponseDto] })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async findByRecipe(
    @Param('recipeId') recipeId: string,
  ): Promise<RecipeIngredientResponseDto[]> {
    try {
      const items = await this.ingredientService.getByRecipeId(recipeId);
      return items.map((item) => ({
        id: item.id,
        name: item.name,
        amount: item.amount,
        unit: item.unit,
      }));
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Thêm một nguyên liệu mới vào công thức' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiResponse({ status: HttpStatus.CREATED, type: RecipeIngredientResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu nguyên liệu không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức.' })
  async add(
    @Param('recipeId') recipeId: string,
    @Body() dto: CreateRecipeIngredientDto,
  ): Promise<RecipeIngredientResponseDto> {
    try {
      const created = await this.ingredientService.add(recipeId, dto);
      return {
        id: created.id,
        name: created.name,
        amount: created.amount,
        unit: created.unit,
      };
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật một nguyên liệu của công thức' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: RecipeIngredientResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Dữ liệu không hợp lệ.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức hoặc nguyên liệu.' })
  async update(
    @Param('recipeId') recipeId: string,
    @Param('id') id: string,
    @Body() dto: UpdateRecipeIngredientDto,
  ): Promise<RecipeIngredientResponseDto> {
    try {
      const updated = await this.ingredientService.update(recipeId, id, dto);
      return {
        id: updated.id,
        name: updated.name,
        amount: updated.amount,
        unit: updated.unit,
      };
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa một nguyên liệu khỏi công thức' })
  @ApiParam({ name: 'recipeId', type: String })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Đã xóa nguyên liệu.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Không tìm thấy công thức hoặc nguyên liệu.' })
  async delete(@Param('recipeId') recipeId: string, @Param('id') id: string): Promise<void> {
    try {
      await this.ingredientService.delete(recipeId, id);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  private handleDomainError(error: unknown): never {
    if (
      error instanceof RecipeNotFoundException ||
      error instanceof RecipeIngredientNotFoundException
    ) {
      throw new NotFoundException(error.message);
    }
    if (error instanceof InvalidRecipeDataException) {
      throw new BadRequestException(error.message);
    }
    throw error;
  }
}
