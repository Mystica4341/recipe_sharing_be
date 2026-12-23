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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserRole } from '../../../domain/enums/user/UserRole.js';
import { JwtAuthGuard } from '../../../../../shared/auth/JwtAuthGuard.js';
import { RolesGuard } from '../../../../../shared/auth/RolesGuard.js';
import { Roles } from '../../../../../shared/auth/RolesDecorator.js';
import {
  INGREDIENT_DICTIONARY_SERVICE_PORT,
  type IIngredientDictionaryService,
} from '../../../ports/in/ingredient/IIngredientDictionaryService.js';
import { IngredientDictionaryAlreadyExistsException } from '../../../domain/exceptions/ingredient/IngredientDictionaryAlreadyExistsException.js';
import { IngredientDictionaryNotFoundException } from '../../../domain/exceptions/ingredient/IngredientDictionaryNotFoundException.js';
import { InvalidIngredientDictionaryDataException } from '../../../domain/exceptions/ingredient/InvalidIngredientDictionaryDataException.js';
import { CreateIngredientDictionaryDto } from './dto/ingredient/CreateIngredientDictionaryDto.js';
import { UpdateIngredientDictionaryDto } from './dto/ingredient/UpdateIngredientDictionaryDto.js';
import { IngredientDictionaryResponseDto } from './dto/ingredient/IngredientDictionaryResponseDto.js';

@ApiTags('ingredients')
@Controller('ingredients')
export class IngredientDictionaryController {
  constructor(
    @Inject(INGREDIENT_DICTIONARY_SERVICE_PORT)
    private readonly ingredientDictionaryService: IIngredientDictionaryService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lấy hoặc tìm kiếm từ điển nguyên liệu chuẩn (Public)' })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'category', required: false, type: String })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: HttpStatus.OK, type: [IngredientDictionaryResponseDto] })
  async findAll(
    @Query('q') q?: string,
    @Query('category') category?: string,
    @Query('limit') limit?: string,
  ): Promise<IngredientDictionaryResponseDto[]> {
    const parsedLimit = limit ? Number.parseInt(limit, 10) : undefined;
    const items = await this.ingredientDictionaryService.getAll({
      keyword: q,
      category,
      limit: parsedLimit && !Number.isNaN(parsedLimit) ? parsedLimit : undefined,
    });
    return items.map((item) => IngredientDictionaryResponseDto.fromDomain(item));
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Thêm nguyên liệu chuẩn vào từ điển (Admin)' })
  @ApiResponse({ status: HttpStatus.CREATED, type: IngredientDictionaryResponseDto })
  async create(
    @Body() dto: CreateIngredientDictionaryDto,
  ): Promise<IngredientDictionaryResponseDto> {
    try {
      const created = await this.ingredientDictionaryService.create({
        name: dto.name,
        category: dto.category,
        defaultUnit: dto.defaultUnit,
      });
      return IngredientDictionaryResponseDto.fromDomain(created);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Cập nhật nguyên liệu chuẩn trong từ điển (Admin)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, type: IngredientDictionaryResponseDto })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateIngredientDictionaryDto,
  ): Promise<IngredientDictionaryResponseDto> {
    try {
      const updated = await this.ingredientDictionaryService.update(id, {
        name: dto.name,
        category: dto.category,
        defaultUnit: dto.defaultUnit,
      });
      return IngredientDictionaryResponseDto.fromDomain(updated);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xóa nguyên liệu khỏi từ điển (Admin)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.NO_CONTENT })
  async delete(@Param('id') id: string): Promise<void> {
    try {
      await this.ingredientDictionaryService.delete(id);
    } catch (error) {
      this.handleDomainError(error);
    }
  }

  private handleDomainError(error: unknown): never {
    if (error instanceof IngredientDictionaryNotFoundException) {
      throw new NotFoundException(error.message);
    }
    if (error instanceof IngredientDictionaryAlreadyExistsException) {
      throw new ConflictException(error.message);
    }
    if (error instanceof InvalidIngredientDictionaryDataException) {
      throw new BadRequestException(error.message);
    }
    throw error;
  }
}
