import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateRecipeIngredientDto {
  @ApiPropertyOptional({ example: 'Thịt bò nạm', description: 'Tên nguyên liệu mới' })
  name?: string;

  @ApiPropertyOptional({
    example: '2/3',
    description: 'Định lượng mới (số hoặc phân số bếp như 1/4, 2/3, 1 1/2)',
    oneOf: [{ type: 'number' }, { type: 'string' }],
  })
  amount?: number | string;

  @ApiPropertyOptional({ example: 'g', description: 'Đơn vị đo lường mới' })
  unit?: string;
}
