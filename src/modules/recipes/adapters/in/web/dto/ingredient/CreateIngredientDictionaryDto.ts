import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateIngredientDictionaryDto {
  @ApiProperty({ example: 'Khoai tây', description: 'Tên nguyên liệu chuẩn' })
  name: string;

  @ApiPropertyOptional({ example: 'Rau củ & Thảo mộc', nullable: true })
  category?: string | null;

  @ApiPropertyOptional({ example: 'củ', default: 'g' })
  defaultUnit?: string;
}
