import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateCategoryDto {
  @ApiPropertyOptional({ example: 'Món Súp & Canh' })
  name?: string;

  @ApiPropertyOptional({ example: 'mon-sup-canh' })
  slug?: string;

  @ApiPropertyOptional({
    example: 'Tổng hợp các món canh và súp nóng hổi',
    nullable: true,
  })
  description?: string | null;
}
