import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateIngredientDictionaryDto {
  @ApiPropertyOptional({ example: 'Khoai tây Đà Lạt' })
  name?: string;

  @ApiPropertyOptional({ example: 'Rau củ & Thảo mộc', nullable: true })
  category?: string | null;

  @ApiPropertyOptional({ example: 'củ' })
  defaultUnit?: string;
}
