import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateTagDto {
  @ApiPropertyOptional({ example: 'Món Ngày Tết' })
  name?: string;

  @ApiPropertyOptional({ example: 'mon-ngay-tet' })
  slug?: string;
}
